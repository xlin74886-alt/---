use std::{process::Command, env, path::PathBuf};
use regex::Regex;
use tauri::{Window, Emitter};
use serde_json::json;
use log::{error, info};

// 导入时间轴相关的类型
use crate::use_ffmpeg::{TimelinePO, TrackPO, MetaData};

// 辅助函数：发送错误事件
pub fn emit_error(window: &Window, path: &str, error: &str) {
    error!("{}", error);
    window.emit("thumbnail_error", json!({
        "path": path,
        "error": error
    })).ok();
}

pub fn get_video_duration(path: &str) -> Result<f64, String> {
    let output = Command::new("ffprobe")
        .args(&[
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            path,
        ])
        .output()
        .map_err(|e| e.to_string())?;

    if output.status.success() {
        String::from_utf8_lossy(&output.stdout)
            .trim()
            .parse::<f64>()
            .map_err(|e| e.to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
} 

/// 跨平台获取FFmpeg路径（支持开发/生产环境）
pub fn get_ffmpeg_path() -> Result<PathBuf, String> {
    let exe_dir = env::current_exe()
        .map_err(|e| format!("执行路径获取失败: {}", e))?
        .parent()
        .ok_or("无法定位父目录")?.to_path_buf();

    // 生产环境路径：应用目录/bin/ffmpeg(.exe)
    let prod_path = exe_dir.join("bin/ffmpeg")
        .with_extension(env::consts::EXE_EXTENSION);

    // 开发环境路径（Cargo工作目录）
    let dev_path = PathBuf::from("ffmpeg")
        .with_extension(env::consts::EXE_EXTENSION);

    if prod_path.exists() { Ok(prod_path) } 
    else if dev_path.exists() { Ok(dev_path) }
    else { Err("FFmpeg未找到".into()) }
}

/// 使用正则表达式解析时长字符串
pub fn parse_duration_str(output: &str) -> Result<String, String> {
    let re = Regex::new(r"Duration:\s*\d{2}:(\d{2}:\d{2}\.\d{2})").map_err(|e| e.to_string())?;
    
    re.captures(output)
        .and_then(|c| c.get(1))
        .map(|m| m.as_str().to_string())
        .ok_or("未找到有效持续时间".into())
}

// 解析帧率
pub fn parse_fps(output: &str) -> Result<f64, String> {
    // 尝试匹配第一种帧率格式 (fps)
    let re_fps = Regex::new(r", (\d+(\.\d+)?) fps,").map_err(|e| e.to_string())?;
    if let Some(caps) = re_fps.captures(output) {
        return caps[1].parse::<f64>().map_err(|e| e.to_string());
    }
    
    // 尝试匹配第二种帧率格式 (tbr)
    let re_tbr = Regex::new(r", (\d+(\.\d+)?) tbr,").map_err(|e| e.to_string())?;
    if let Some(caps) = re_tbr.captures(output) {
        return caps[1].parse::<f64>().map_err(|e| e.to_string());
    }
    
    Err("无法解析视频帧率".into())
}

// 解析视频比例
pub fn parse_aspect(output: &str) -> Result<f64, String> {
    // 尝试匹配 DAR 比例
    let re_dar = Regex::new(r"DAR\s+(\d+):(\d+)").map_err(|e| e.to_string())?;
    if let Some(caps) = re_dar.captures(output) {
        let width: f64 = caps[1].parse::<f64>().map_err(|e| e.to_string())?;
        let height: f64 = caps[2].parse::<f64>().map_err(|e| e.to_string())?;
        return Ok(width / height);
    }

    // 尝试匹配视频尺寸
    let re_size = Regex::new(r"(\d+)x(\d+)").map_err(|e| e.to_string())?;
    if let Some(caps) = re_size.captures(output) {
        let width: f64 = caps[1].parse::<f64>().map_err(|e| e.to_string())?;
        let height: f64 = caps[2].parse::<f64>().map_err(|e| e.to_string())?;
        return Ok(width / height);
    }

    // 如果都无法匹配,返回默认的16:9比例
    Ok(16.0 / 9.0)
}

/// 使用mp4库获取视频宽高比
pub fn get_aspect_ratio_with_mp4(path: &str) -> Result<f64, String> {
    use std::fs::File;
    use mp4::{Mp4Reader, TrackType};
    
    let file = File::open(path)
        .map_err(|e| format!("无法打开文件: {}", e))?;

    let size = file.metadata()
        .map_err(|e| format!("无法获取文件元数据: {}", e))?
        .len();
    
    let mp4 = Mp4Reader::read_header(file, size)
        .map_err(|e| format!("无法读取MP4文件头: {}", e))?;
    
    // 获取视频轨道
    let video_track = mp4.tracks()
        .values()
        .find(|track| track.track_type().map_or(false, |t| t == TrackType::Video))
        .ok_or("未找到视频轨道")?;
    
    // 获取视频尺寸
    let width = video_track.width() as f64;
    let height = video_track.height() as f64;
    
    if width == 0.0 || height == 0.0 {
        return Err("无法获取有效的视频尺寸".to_string());
    }
    
    let aspect_ratio = width / height;
    info!("使用mp4库获取宽高比: {}x{} = {}", width, height, aspect_ratio);
    
    Ok(aspect_ratio)
}

/// 视频导出实现函数
pub fn export_video_impl(timeline: TimelinePO, main_meta: MetaData, output_path: String) -> Result<(), String> {
    // 获取FFmpeg路径
    let ffmpeg_path = get_ffmpeg_path()?;
    
    // 按z值对轨道排序，z值越小优先级越高
    let mut sorted_tracks = timeline.track_list;
    sorted_tracks.sort_by_key(|track| track.z);

    // 按顺序取出所有轨道的所有clip
    let clip_list: Vec<_> = sorted_tracks
        .iter()
        .flat_map(|track| &track.clips)
        .enumerate()
        .collect();
    
    // 计算时间轴总长度
    let total_duration = calculate_total_duration(&sorted_tracks.iter().collect::<Vec<_>>());
    
    // 获取主视频分辨率
    let (width, height) = get_main_video_wh(&main_meta.path)?;
    info!("start export video {}x{}", width, height);

    // 创建ffmpeg指令
    let mut input_args = Vec::<String>::new();
    let mut video_arg = String::new();
    let mut audio_arg = String::new();
    let mut overlay_arg = String::new();
    let mut mix_arg = String::new();

    // 遍历clip
    for (k, v) in clip_list.iter() {
        input_args.extend(["-i".into(), v.meta_data.path.clone()]);

        video_arg.push_str(&format!(
            "[{i0}:v]trim=start={in}:end={out},setpts=PTS-STARTPTS+{start}/TB,\
             scale={w}:{h}:force_original_aspect_ratio=decrease[scaled{i1}];\
             [scaled{i1}]pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:black[v{i1}];\
            ",
            i0 = k,
            in = v.in_point,
            out = v.out_point,
            start = v.timeline_start,
            w = width,
            h = height,
            i1 = k + 1,
        ));

        audio_arg.push_str(&format!(
            "[{i0}:a?]atrim=start={in}:end={out},asetpts=PTS-STARTPTS,adelay={delay}|{delay}[a{i1}];\
            ",
            i0 = k,
            in = v.in_point,
            out = v.out_point,
            delay = (v.timeline_start * 1000.0).round(),
            i1 = k + 1,
        ));

        overlay_arg.push_str(&format!(
            "[{bg}][v{i1}]overlay=eof_action=pass[{over}];\
            ",
            bg = if *k == 0 { "bg".into() } else { format!("tmp{}", k) },
            i1 = k + 1,
            over = if *k == clip_list.len() - 1 { "vout".to_string() } else { format!("tmp{}", k + 1) }
        ));

        mix_arg.push_str(&format!("[a{}]",  k + 1));
    }
    // 构建完整命令
    let mut command = Command::new(&ffmpeg_path);
    command.args(&input_args)
        .args(["-filter_complex", &format!("color=c=black:size={w}x{h}:r={r}:d={d}[bg];\
            {video}{audio}{overlay}{mix}amix=inputs={len}:duration=longest[aout]\
            ",
            w = width, 
            h = height,
            r = main_meta.fps, 
            d = total_duration,
            len = clip_list.len(),
            video = video_arg,
            audio = audio_arg,
            overlay = overlay_arg,
            mix = mix_arg,
        )])
        .args([
            "-map", "[vout]",
            "-map", "[aout]",
            "-c:v", "libx264",
            // "-c:v", "h264_nvenc", // NVIDIA显卡
            "-preset", "fast",
            "-crf", "17",
            "-c:a", "aac",
            "-b:a", "256k",
            "-hide_banner",
            "-loglevel", "error",
            "-stats",
            &output_path
        ]);

    // 打印完整命令
    info!("执行FFmpeg命令: {:?}", command);

    // 执行命令
    let output = command.output()
        .map_err(|e| format!("FFmpeg执行失败: {}", e))?;

    info!("导出完成: {}", &String::from_utf8_lossy(&output.stderr));
    Ok(())
}

fn calculate_total_duration(tracks: &[&TrackPO]) -> f64 {
    let mut max_end: f64 = 0.0;
    
    for track in tracks {
        for clip in &track.clips {
            let clip_end = clip.timeline_start + (clip.out_point - clip.in_point);
            max_end = max_end.max(clip_end);
        }
    }
    
    max_end.max(1.0) // 至少1秒
}
fn get_main_video_wh(path: &str) -> Result<(f64, f64), String> {
    info!("开始获取视频尺寸，路径: {}", path);
    
    let ffmpeg_path = get_ffmpeg_path()?;

    let output = Command::new(ffmpeg_path)
        .arg("-i")
        .arg(path)
        .arg("-hide_banner")
        .output()
        .map_err(|e| format!("Failed to execute ffmpeg: {}", e))?;

    let stderr = String::from_utf8(output.stderr)
        .map_err(|e| format!("Failed to convert stderr to string: {}", e))?;
    info!("完整FFmpeg输出:\n{}", stderr);
    
    let re = Regex::new(r"Video:.*? (\d{2,5})x(\d{2,5}) ")
        .map_err(|e| format!("Regex compilation failed: {}", e))?;
    
    if let Some(caps) = re.captures(&stderr) {
        let width: f64 = caps.get(1)
            .ok_or("Width capture group missing")?
            .as_str()
            .parse()
            .map_err(|e| format!("Parsing width failed: {}", e))?;
        
        let height: f64 = caps.get(2)
            .ok_or("Height capture group missing")?
            .as_str()
            .parse()
            .map_err(|e| format!("Parsing height failed: {}", e))?;
        
        info!("获取分辨率：{}x{}", width, height);
        return Ok((width, height));
    } else {
        info!("没有获取到分辨率");
    }
    
    Err("Video resolution not found".into())
}