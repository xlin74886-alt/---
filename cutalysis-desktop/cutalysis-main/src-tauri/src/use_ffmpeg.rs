use std::{process::Command, time::Duration, io::Read};
use base64::{engine::general_purpose, Engine as _};
use tempfile::NamedTempFile;
use tauri::{Window, Emitter};
use serde_json::json;
use log::{error, info};
use crate::ffmpeg_utils::*;

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct TimelinePO {
    pub track_list: Vec<TrackPO>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct TrackPO {
    pub z: i32,
    pub clips: Vec<ClipPO>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ClipPO {
    pub z: i32,
    pub meta_data: MetaData,
    pub timeline_start: f64, // 秒
    pub in_point: f64,      // 秒
    pub out_point: f64,     // 秒
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct MetaData {
    pub name: String,
    pub duration: f64,
    pub path: String,
    pub fps: f64,
    pub aspect: f64,
}

#[tauri::command]
pub async fn export_video(
    timeline: TimelinePO,
    main_meta: MetaData,
    output_path: String,
    window: Window, // 必须传入窗口对象
) -> Result<(), String> {
    let (tx, rx) = std::sync::mpsc::channel();

    std::thread::spawn(move || {
        info!("开始导出视频");
        let result = crate::ffmpeg_utils::export_video_impl(timeline, main_meta, output_path);
        tx.send(result).unwrap(); // 无论成功/失败都发送结果
    });

    // 等待后台线程完成
    match rx.recv() {
        Ok(Ok(())) => {
            // 导出成功时发送通知（可选）
            window.emit("export_progress", "success").ok();
            Ok(())
        },
        Ok(Err(e)) => {
            // 导出失败处理
            window.emit("export_progress", "error").ok();
            Err(format!("导出失败: {}", e))
        },
        Err(e) => {
            // 线程通信失败
            Err(format!("内部错误: {}", e))
        }
    }
}

#[tauri::command]
pub async fn generate_thumbnails(
    window: Window,
    path: String,
) -> Result<(), String> {
    let window_clone = window.clone();
    let path_clone = path.clone();
    
    std::thread::spawn(move || {
        let duration = match get_video_duration(&path_clone) {
            Ok(d) => d as usize,
            Err(e) => {
                emit_error(&window_clone, &path_clone, &format!("获取视频时长失败: {}", e));
                return;
            }
        };
        
        info!("视频时长: {}秒", duration);
        
        let ffmpeg_path = match get_ffmpeg_path() {
            Ok(p) => p,
            Err(e) => {
                emit_error(&window_clone, &path_clone, &format!("获取FFmpeg路径失败: {}", e));
                return;
            }
        };
        
        let temp_dir = match tempfile::tempdir() {
            Ok(dir) => dir,
            Err(e) => {
                emit_error(&window_clone, &path_clone, &format!("创建临时目录失败: {}", e));
                return;
            }
        };
        
        let output_pattern = temp_dir.path().join("thumb_%04d.jpg").to_string_lossy().into_owned();
        
        let ffmpeg_result = Command::new(&ffmpeg_path)
            .args([
                "-i", &path_clone,
                "-vf", "fps=1,scale=-1:160:force_original_aspect_ratio=decrease",
                "-q:v", "31",
                "-f", "image2",
                "-y", &output_pattern
            ])
            .output();
            
        if let Err(e) = ffmpeg_result {
            emit_error(&window_clone, &path_clone, &format!("FFmpeg执行失败: {}", e));
            return;
        }
        
        let batch_size = 10; // 每批发送10个缩略图
        let mut batch = Vec::<String>::with_capacity(batch_size);
        
        for second in 0..duration {
            let thumb_path = temp_dir.path().join(format!("thumb_{:04}.jpg", second + 1));
            
            match std::fs::read(&thumb_path) {
                Ok(buffer) => {
                    let base64_thumb = format!("data:image/jpeg;base64,{}", general_purpose::STANDARD.encode(&buffer));

                    batch.push(base64_thumb);
                    
                    // 达到批次大小或最后一批时发送
                    if batch.len() >= batch_size || second == duration - 1 {
                        window_clone.emit("thumbnail_batch", json!({
                            "path": &path_clone,
                            "thumbnails": batch
                        })).ok();
                        
                        batch.clear();
                        std::thread::sleep(Duration::from_millis(50)); // 节流
                    }
                },
                Err(e) => {
                    error!("无法读取缩略图 {}: {}", thumb_path.display(), e);
                    continue;
                }
            }
        }
        
        window_clone.emit("thumbnails_complete", json!({
            "path": path_clone,
            "count": duration
        })).ok();
        
        info!("视频缩略图生成完成");
    });
    
    Ok(())
}

#[tauri::command]
pub fn get_media_duration(path: String) -> Result<(String, f64, f64), String> {
    // 检查文件是否存在
    if !std::path::Path::new(&path).exists() {
        return Err("文件不存在".to_string());
    }

    // 动态定位FFmpeg可执行文件（跨平台兼容方案）
    let ffmpeg_path = get_ffmpeg_path()
        .map_err(|e| format!("找不到FFmpeg: {}", e))?;

    // 执行FFmpeg元数据查询命令（通过stderr获取输出）
    let output = Command::new(&ffmpeg_path)
        .args(["-i", &path])
        .output()
        .map_err(|e| format!("FFmpeg执行失败: {}", e))?;

    // 检查输出是否为空
    if output.stderr.is_empty() {
        return Err("无法获取媒体信息".to_string());
    }

    // 解析持续时间字符串（正则表达式方案）
    let output_str = String::from_utf8_lossy(&output.stderr);
    let duration = parse_duration_str(&output_str)
        .map_err(|e| format!("解析视频时长失败: {}", e))?;
    let fps = parse_fps(&output_str)
        .map_err(|e| format!("解析视频帧率失败: {}", e))?;
    
    // 优先使用mp4库获取宽高比，如果失败则回退到ffmpeg方法
    let aspect = match crate::ffmpeg_utils::get_aspect_ratio_with_mp4(&path) {
        Ok(ratio) => ratio,
        Err(e) => {
            info!("mp4库获取宽高比失败: {}，回退到ffmpeg方法", e);
            parse_aspect(&output_str)
                .map_err(|e| format!("解析视频宽高比失败: {}", e))?
        }
    };

    Ok((duration, fps, aspect))
}

#[tauri::command]
pub async fn get_thumbnail_base64(
    path: String,
    timestamp: Option<String> // 可选时间点
) -> Result<String, String> {
    // 创建临时文件
    let temp_file = NamedTempFile::new()
        .map_err(|e| format!("创建临时文件失败: {}", e))?;
    let temp_path = temp_file.path().to_str()
        .ok_or("临时文件路径无效")?.to_string();

    // 执行FFmpeg截图
    let timestamp = timestamp.unwrap_or_else(|| "00:00:01".to_string());
    let ffmpeg_path = get_ffmpeg_path()?;
    Command::new(&ffmpeg_path)
        .args([
            "-ss", &timestamp,
            "-i", &path,
            "-vf", &format!("scale={}:{}:force_original_aspect_ratio=decrease", 
                320, 180),
            "-vframes", "1",
            "-q:v", "31", //better 1-31 worse
            "-f", "image2",
            "-y", &temp_path
        ])
        .output()
        .map_err(|e| format!("FFmpeg执行失败: {}", e))?;

    // 读取临时文件并编码为Base64
    let mut file = std::fs::File::open(&temp_path)
        .map_err(|e| format!("打开临时文件失败: {}", e))?;
    let mut buffer = Vec::new();
    file.read_to_end(&mut buffer)
        .map_err(|e| format!("读取文件失败: {}", e))?;

    Ok(general_purpose::STANDARD.encode(&buffer))
}