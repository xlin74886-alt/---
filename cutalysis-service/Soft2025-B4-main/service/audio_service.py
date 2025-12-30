from dataclasses import dataclass
import logging
from pathlib import Path
import subprocess
from typing import Any, Dict, List, Optional

from pydub import AudioSegment

from utils.df import correctText
from utils.split import strict_comma_split


logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def strict_comma_split(segment: Dict) -> List[Dict]:
    """增强版严格逗号分割，处理空文本问题"""
    # 预处理：清理原始文本
    raw_text = segment['text'].strip().rstrip('。,.;！？!?')
    if not raw_text:
        return []

    # 获取所有逗号位置（包括中英文逗号）
    comma_indices = get_comma_positions(segment['words'])
    
    # INSERT_YOUR_CODE
    # 将words按comma_indices分割成多个片段
    words = segment['words']
    split_indices = [0] + comma_indices + [len(words)]
    segments = []
    for i in range(len(split_indices) - 1):
        seg_words = words[split_indices[i]:split_indices[i+1]]
        if not seg_words:
            continue
        # 生成对应的文本
        seg_text = ''.join([w['word'] for w in seg_words])
        # 计算起止时间
        seg_start = seg_words[0]['start']
        seg_end = seg_words[-1]['end']
        # 构建新segment
        new_segment = {
            'text': seg_text.strip(),
            'words': seg_words,
            'start': seg_start,
            'end': seg_end
        }
        segments.append(new_segment)
    return segments

def get_comma_positions(words: List[Dict]) -> List[int]:
    """获取所有逗号在word文本中的位置"""
    positions = []
    for i, word in enumerate(words):
        # 检查单词是否包含逗号
        if ',' in word['word'] or '，' in word['word']:
            positions.append(i+1)
    return positions


@dataclass
class AudioTranscript:
    text: str
    segments: List[Dict[str, Any]]
    language: str

class AudioService:
    def __init__(self, 
                 language: str | None = None,
                 model_size_or_path: str = "medium",
                 device: str = "cpu"):
        """Initialize audio processor with specified Whisper model size or model path. By default, the medium model is used."""
        try:
            from faster_whisper import WhisperModel
            
            # Log cache directory
            cache_dir = Path.home() / ".cache" / "huggingface" / "hub"
            logger.debug(f"Using HuggingFace cache directory: {cache_dir}")
            
            # Force CPU usage for now faster whisper having issues with cudas
            self.device = device
            compute_type = "float32"
            logger.debug(f"Using device: {self.device}")

            self.language = language if language else None

            self.model = WhisperModel(
                model_size_or_path,
                device=device,
                compute_type=compute_type
            )
            logger.info(f"Initiation Input: Model size or path: {model_size_or_path}, Device: {device}, Compute type: {compute_type}, Language: {self.language if self.language else 'auto detected'}")
            logger.debug(f"Successfully loaded Whisper model: {model_size_or_path}")
            
            # Check for ffmpeg installation
            try:
                subprocess.run(['ffmpeg', '-version'], capture_output=True, check=True)
                self.has_ffmpeg = True
            except (subprocess.CalledProcessError, FileNotFoundError):
                self.has_ffmpeg = False
                logger.warning("FFmpeg not found. Please install ffmpeg for better audio extraction.")
                
        except Exception as e:
            logger.error(f"Error loading Whisper model: {e}")
            raise

    def extract_audio(self, video_path: Path, output_dir: Path) -> Optional[Path]:
        """Extract audio from video file and convert to format suitable for Whisper.
        Returns None if video has no audio streams."""
        audio_path = output_dir / "audio.wav"
        output_dir.mkdir(parents=True, exist_ok=True)
        
        try:
            # Extract audio using ffmpeg
            subprocess.run([
                "ffmpeg", "-i", str(video_path),
                "-vn",  # No video
                "-acodec", "pcm_s16le",  # PCM 16-bit little-endian
                "-ar", "16000",  # 16kHz sampling rate
                "-ac", "1",  # Mono
                "-y",  # Overwrite output
                str(audio_path)
            ], check=True, capture_output=True)
            
            logger.debug("Successfully extracted audio using ffmpeg")
            return audio_path
        except subprocess.CalledProcessError as e:
            error_output = e.stderr.decode()
            logger.error(f"FFmpeg error: {error_output}")
            
            # Check if error indicates no audio streams
            if "Output file does not contain any stream" in error_output:
                logger.debug("No audio streams found in video - skipping audio extraction")
                return None
                
            # If error is not about missing audio, try pydub as fallback
            logger.info("Falling back to pydub for audio extraction...")
            try:
                video = AudioSegment.from_file(str(video_path))
                audio = video.set_channels(1).set_frame_rate(16000)
                audio.export(str(audio_path), format="wav")
                logger.debug("Successfully extracted audio using pydub")
                return audio_path
            except Exception as e2:
                logger.error(f"Error extracting audio using pydub: {e2}")
                # If both methods fail, raise error
                raise RuntimeError(
                    "Failed to extract audio. Please install ffmpeg using:\n"
                    "Ubuntu/Debian: sudo apt-get update && sudo apt-get install -y ffmpeg\n"
                    "MacOS: brew install ffmpeg\n"
                    "Windows: choco install ffmpeg"
                )
            

    def transcribe(self, audio_path: Path, correction_model: str = "qwen3") -> Optional[AudioTranscript]:
        # """Transcribe audio file using Whisper with quality checks."""
        accepted_languages = {
                "af", "am", "ar", "as", "az", "ba", "be", "bg", "bn", "bo", "br", "bs", "ca", "cs", "cy", "da", "de", "el", "en", "es", "et", "eu", "fa", "fi", "fo", "fr", "gl", "gu", "ha", "haw", "he", "hi", "hr", "ht", "hu", "hy", "id", "is", "it", "ja", "jw", "ka", "kk", "km", "kn", "ko", "la", "lb", "ln", "lo", "lt", "lv", "mg", "mi", "mk", "ml", "mn", "mr", "ms", "mt", "my", "ne", "nl", "nn", "no", "oc", "pa", "pl", "ps", "pt", "ro", "ru", "sa", "sd", "si", "sk", "sl", "sn", "so", "sq", "sr", "su", "sv", "sw", "ta", "te", "tg", "th", "tk", "tl", "tr", "tt", "uk", "ur", "uz", "vi", "yi", "yo", "zh", "yue"
        }
        # if self.language and self.language not in accepted_languages:
        #     logger.warning(f"Invalid language code: {self.language}, will detect language automatically")
        try:
            # Initial transcription with VAD filtering
            segments, info = self.model.transcribe(
                str(audio_path),
                task="transcribe",
                beam_size=5,
                word_timestamps=True,
                vad_filter=True,
                vad_parameters=dict(min_silence_duration_ms=500),
                language = "zh"
            )

            segments_list = list(segments)
            if not segments_list:
                logger.warning("No speech detected in audio")
                return None
            
            # Convert segments to the expected format
            segment_data = [
                {
                    "text": segment.text,
                    "start": segment.start,
                    "end": segment.end,
                    "words": [
                        {
                            "word": word.word,
                            "start": word.start,
                            "end": word.end
                        }
                        for word in (segment.words or [])
                    ]
                }
                for segment in segments_list
            ]
            
            segment_split = []
            for data in segment_data:
                # 第一步：先用逗号分割
                if len(data['text']) > 35:  
                    initial_segments = strict_comma_split(data)
                    segment_split.extend(initial_segments)
                else:
                    # INSERT_YOUR_CODE
                    segment_split.append(data)

            segment_split = correctText(segment_split, model=correction_model)
        
            # 确保 segment_split 是列表格式
            if isinstance(segment_split, str):
                # 如果返回的是字符串，尝试解析
                try:
                    import json
                    segment_split = json.loads(segment_split)
                except json.JSONDecodeError:
                    # 如果不是有效的JSON，尝试按行解析
                    lines = segment_split.strip().split('\n')
                    temp_segments = []
                    for line in lines:
                        parts = line.split(' ', 2)
                        if len(parts) == 3:
                            start, end, text = parts
                            temp_segments.append({
                                'start': start,
                                'end': end, 
                                'text': text
                            })
                    segment_split = temp_segments
            
            # 最终验证：确保 segment_split 是包含字典的列表
            if not isinstance(segment_split, list) or not all(isinstance(seg, dict) and 'text' in seg for seg in segment_split):
                logger.error("segment_split format is invalid, falling back to original segments")
                segment_split = segment_data
        
            return AudioTranscript(
                text=" ".join(segment["text"] for segment in segment_split),
                segments=segment_split,
                language=info.language
            )

        except Exception as e:
            logger.error(f"Error transcribing audio: {e}")
            logger.exception(e)
            return None

audio_service = AudioService("zh", "large-v3", "cuda")