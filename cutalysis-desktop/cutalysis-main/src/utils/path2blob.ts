import { readFile, readTextFile } from '@tauri-apps/plugin-fs';
import { invoke } from '@tauri-apps/api/core';

export async function path2Blob(filePath: string): Promise<Blob> {
  const extension = filePath.split('.').pop()?.toLowerCase() || '';
  
  const isTextFile = ['txt', 'json', 'csv', 'xml', 'html'].includes(extension);
  
  try {
    const content = isTextFile 
      ? await readTextFile(filePath)
      : await readFile(filePath);

      return new Blob(
        [ content ], 
        { type: getMimeType(extension) }
      );
  } catch (error1) {
    try {
      const content = await invoke<number[]>('read_binary_file', { path: filePath });
      const uint8Array = new Uint8Array(content)
      return new Blob(
        [ uint8Array ], 
        { type: getMimeType(extension) }
      );
    } catch (error2) {
      console.error('文件转换失败:', error1, '第二次文件转换失败：', error2);
      throw new Error(`无法读取文件: ${filePath}`);
    }
  } 
}

function getMimeType(extension: string): string {
  const mimeTypes: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    mp4: 'video/mp4',
    mp3: 'audio/mpeg',
    pdf: 'application/pdf',
    txt: 'text/plain',
    json: 'application/json',
    csv: 'text/csv',
    html: 'text/html',
    ico: 'image/x-icon'
  };
  
  return mimeTypes[extension] || 'application/octet-stream';
}