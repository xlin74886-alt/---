#[cfg_attr(mobile, tauri::mobile_entry_point)]

mod use_ffmpeg;
mod use_sys_file;
mod ffmpeg_utils;

pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .plugin(tauri_plugin_shell::init())
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .invoke_handler(tauri::generate_handler![
      use_ffmpeg::export_video,
      use_ffmpeg::generate_thumbnails,
      use_ffmpeg::get_media_duration,
      use_ffmpeg::get_thumbnail_base64,
      use_sys_file::get_video_stream,
      use_sys_file::read_binary_file,
      use_sys_file::get_file_size,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}