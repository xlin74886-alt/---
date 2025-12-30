use tokio::{
    fs::File,          // 异步文件操作
    io::{AsyncReadExt, BufReader}, // 异步IO
};
use tauri::Emitter;    // Window 发射事件需要
use std::fs;

#[tauri::command]
pub async fn get_video_stream(
    path: String,
    window: tauri::Window,
) -> Result<(), String> {
    let file = File::open(&path)
        .await
        .map_err(|e| e.to_string())?; // 手动转换为String
    let mut reader = BufReader::new(file);
    let mut buf = vec![0; 1024 * 1024]; // 1MB buffer
    let mut pos = 0;

    loop {
        let n = reader.read(&mut buf)
            .await
            .map_err(|e| e.to_string())?;
        if n == 0 { break; }
        
        window.emit("video-chunk", (pos, buf[..n].to_vec()))
            .map_err(|e| e.to_string())?;
        pos += n as u64;
    }
    
    Ok(())
}

#[tauri::command]
pub fn read_binary_file(path: String) -> Vec<u8> {
    fs::read(path).expect("无法读取文件")
}

#[tauri::command]
pub fn get_file_size(path: String) -> Result<u64, String> {
    let metadata = fs::metadata(&path)
        .map_err(|e| format!("无法获取文件元数据: {}", e))?;
    Ok(metadata.len())
}