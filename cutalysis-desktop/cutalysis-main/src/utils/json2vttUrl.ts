import type { SubtitleDTO } from "@/models/core/DTO/VideoServiceDTO";
import json2vttStr from "./json2vttStr";

export default function json2vttUrl(subtitlesJson: SubtitleDTO) {
    const vttContent = json2vttStr(subtitlesJson)
    
    const blob = new Blob([vttContent], { type: 'text/vtt' });

    return URL.createObjectURL(blob);
}