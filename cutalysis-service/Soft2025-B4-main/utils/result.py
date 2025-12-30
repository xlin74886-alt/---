import logging
import shutil
from pathlib import Path
from typing import Any, Dict, Tuple

from flask import jsonify

class ResponseWrapper:
    @staticmethod
    def success(data: Any = None, message: str = "success"):
        """成功响应"""
        return jsonify({
            "code": 200,
            "message": message,
            "data": data
        }), 200, {"Content-Type": "application/json"}
    
    @staticmethod
    def error(message: str, code: int = 400):
        """错误响应"""
        return jsonify({
            "code": code,
            "message": message,
            "data": None
        }), code, {"Content-Type": "application/json"}

def get_log_level(level_str: str) -> int:
    """Convert string log level to logging constant."""
    levels = {
        'DEBUG': logging.DEBUG,
        'INFO': logging.INFO,
        'WARNING': logging.WARNING,
        'ERROR': logging.ERROR,
        'CRITICAL': logging.CRITICAL
    }
    return levels.get(level_str.upper(), logging.INFO)

def cleanup_files(output_dir: Path):
    """Clean up temporary files and directories."""
    try:
        frames_dir = output_dir / "frames"
        if frames_dir.exists():
            shutil.rmtree(frames_dir)
            logging.debug(f"Cleaned up frames directory: {frames_dir}")
            
        audio_file = output_dir / "audio.wav"
        if audio_file.exists():
            audio_file.unlink()
            logging.debug(f"Cleaned up audio file: {audio_file}")
    except Exception as e:
        logging.error(f"Error during cleanup: {e}") 