import type { SubtitleDTO } from "@/models/core/DTO/VideoServiceDTO";

export default function json2vttStr(subtitlesJson: SubtitleDTO) {
    let vttContent = 'WEBVTT\n\n';
    
    subtitlesJson.transcript.segments.forEach((sub, index) => {
      vttContent += `${formatTime(sub.start)} --> ${formatTime(sub.end)}\n`;
      vttContent += `${sub.text}\n`;
      vttContent += `${sub.translate ? sub.translate + '\n' : ''}\n`;
    });

    return vttContent
}
  
function formatTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = (seconds % 60).toFixed(3);
  
  return [
      hours.toString().padStart(2, '0'),
      minutes.toString().padStart(2, '0'),
      secs.toString().padStart(6, '0')
  ].join(':');
}