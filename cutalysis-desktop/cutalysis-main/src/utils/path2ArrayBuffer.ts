import { readFile } from '@tauri-apps/plugin-fs';

export async function path2ArrayBuffer(filePath: string): Promise<ArrayBuffer> {
  try {
    const content = await readFile(filePath);

    return content
  } catch (error) {
    throw new Error(`路径为 ${filePath} 的文件转换失败: ${error}`);
  }
}