import json
import logging
import os
from pathlib import Path

from flask import Blueprint, request, send_file, current_app as app

from model.config import get_config
from service.audio_service import audio_service
from service.ppt_service import ppt_service
from utils.df import summaryFromText, extractFromText, syllabusFromText, translateText
from utils.result import ResponseWrapper


video_bp = Blueprint('video', __name__, url_prefix='/')

logger = logging.getLogger(__name__)

def get_model_for_task(task_type: str = "general") -> str:
    """获取指定任务类型应该使用的模型"""
    config = get_config()
    if task_type in config.model_settings:
        return config.model_settings[task_type]
    
    # 回退到默认模型
    return config.default_model


@video_bp.route('/subtitle', methods=['GET'])
def get_subtitle():
    filename = request.args.get('filename')
    if not filename:
        return ResponseWrapper.error("缺少文件名参数")

    output_dir = Path(app.config['OUTPUT_FOLDER'])
    video_path = Path(app.config['UPLOAD_FOLDER']) / filename
    if not os.path.exists(video_path):
        return ResponseWrapper.error("文件不存在", 404)

    try:
        transcript = None
        audio_path = None

        logger.debug("Initializing audio processing...")

        logger.info("Extracting audio from video...")
        try:
            audio_path = audio_service.extract_audio(video_path, output_dir)
        except Exception as e:
            logger.error(f"Error extracting audio: {e}")
            audio_path = None

        if audio_path is None:
            logger.debug("No audio found in video - skipping transcription")
            return ResponseWrapper.error("视频中没有检测到音频")
        else:
            logger.info("Transcribing audio...")
            # 获取字幕纠错任务应该使用的模型
            correction_model = get_model_for_task('subtitle')
            transcript = audio_service.transcribe(audio_path, correction_model=correction_model)
            if transcript is None:
                return ResponseWrapper.error("无法生成可靠的字幕")

        segments = transcript.segments
        if not segments:
            return ResponseWrapper.error("没有可用的字幕数据", 404)

        results = {
            "transcript": {
                "text": transcript.text if transcript else None,
                "segments": transcript.segments if transcript else None
            } if transcript else None
        }

        json_filename = Path(filename).stem + ".json"
        with open(output_dir / json_filename, "w", encoding='utf-8') as f:
            json.dump(results, f, indent=2, ensure_ascii=False)

        return ResponseWrapper.success(results)
    except Exception as e:
        logger.error(f"Error generating subtitle: {e}")
        return ResponseWrapper.error(f"生成字幕失败: {str(e)}", 500)
    finally:
        if audio_path and os.path.exists(audio_path):
            os.remove(audio_path)


@video_bp.route('/summary', methods=['GET'])
def get_summary():
    filename = request.args.get('filename')
    if not filename:
        return ResponseWrapper.error("缺少文件名参数")

    json_filename = Path(app.config['OUTPUT_FOLDER']) / f"{Path(filename).stem}.json"
    video_path = Path(app.config['UPLOAD_FOLDER']) / filename

    if not os.path.exists(json_filename):
        try:
            transcript = None
            audio_path = None

            logger.debug("Initializing audio processing...")

            logger.info("Extracting audio from video...")
            try:
                audio_path = audio_service.extract_audio(video_path, app.config['OUTPUT_FOLDER'])
            except Exception as e:
                logger.error(f"Error extracting audio: {e}")
                audio_path = None

            if audio_path is None:
                logger.debug("No audio found in video - skipping transcription")
                return ResponseWrapper.error("视频中没有检测到音频")
            else:
                logger.info("Transcribing audio...")
                # 获取字幕纠错任务应该使用的模型
                correction_model = get_model_for_task('subtitle')
                transcript = audio_service.transcribe(audio_path, correction_model=correction_model)
                if transcript is None:
                    return ResponseWrapper.error("无法生成可靠的字幕")

            segments = transcript.segments
            if not segments:
                return ResponseWrapper.error("没有可用的字幕数据", 404)

            results = {
                "transcript": {
                    "text": transcript.text if transcript else None,
                    "segments": transcript.segments if transcript else None
                } if transcript else None
            }

            json_filename = Path(filename).stem + ".json"
            with open(app.config['OUTPUT_FOLDER'] / json_filename, "w", encoding='utf-8') as f:
                json.dump(results, f, indent=2, ensure_ascii=False)

            return ResponseWrapper.success(results)
        except Exception as e:
            logger.error(f"Error generating subtitle: {e}")
            return ResponseWrapper.error(f"生成字幕失败: {str(e)}", 500)
        finally:
            if audio_path and os.path.exists(audio_path):
                os.remove(audio_path)

    # 获取summary任务应该使用的模型
    model = get_model_for_task('summary')
    summary = summaryFromText(json_filename, model=model) # type: ignore

    return ResponseWrapper.success(summary)


@video_bp.route('/extract', methods=['GET'])
def get_extract():
    filename = request.args.get('filename')
    if not filename:
        return ResponseWrapper.error("缺少文件名参数")

    json_filename = Path(app.config['OUTPUT_FOLDER']) / f"{Path(filename).stem}.json"
    if not os.path.exists(json_filename):
        return ResponseWrapper.error("文件不存在", 404)

    try:
        # 获取extract任务应该使用的模型
        model = get_model_for_task('extract')
        # 生成知识图谱
        echarts_data = extractFromText(str(json_filename), model=model)
        if not echarts_data:
            return ResponseWrapper.error("生成知识图谱失败", 400)

        return ResponseWrapper.success(echarts_data)

    except Exception as e:
        logger.error(f"Error generating knowledge graph: {e}")
        return ResponseWrapper.error(f"生成知识图谱失败: {str(e)}", 500)


@video_bp.route('/syllabus', methods=['GET'])
def get_syllabus():
    filename = request.args.get('filename')
    if not filename:
        return ResponseWrapper.error("缺少文件名参数")

    json_filename = Path(app.config['OUTPUT_FOLDER']) / f"{Path(filename).stem}.json"

    # 获取syllabus任务应该使用的模型
    model = get_model_for_task('syllabus')
    summary = syllabusFromText(json_filename, model=model) # type: ignore

    return ResponseWrapper.success(summary)


@video_bp.route('/translate', methods=['POST'])
def get_translate():
    try:
        data = request.get_json()
        if not data:
            return ResponseWrapper.error("缺少请求数据")

        filename = data.get('filename')
        target_language = data.get('target_language', 'en')

        if not filename:
            return ResponseWrapper.error("缺少文件名参数")

        json_filename = Path(app.config['OUTPUT_FOLDER']) / f"{Path(filename).stem}.json"
        if not os.path.exists(json_filename):
            return ResponseWrapper.error("文件不存在", 404)

        # 获取translate任务应该使用的模型
        model = get_model_for_task('translate')
        translated_text = translateText(str(json_filename), target_language, model=model)

        return ResponseWrapper.success(translated_text)

    except Exception as e:
        logger.error(f"Error translating text: {e}")
        return ResponseWrapper.error(f"翻译失败: {str(e)}", 500)


@video_bp.route('/generate_ppt', methods=['POST'])
def generate_ppt():
    try:
        data = request.get_json()
        if not data:
            return ResponseWrapper.error("缺少请求数据")

        filename = data.get('filename')
        if not filename:
            return ResponseWrapper.error("缺少文件名参数")

        json_filename = Path(app.config['OUTPUT_FOLDER']) / f"{Path(filename).stem}.json"
        if not os.path.exists(json_filename):
            return ResponseWrapper.error("文件不存在", 404)

        # 获取PPT生成任务应该使用的模型
        model = get_model_for_task('syllabus')
        
        # 生成PPT
        ppt_path = ppt_service.generate_ppt(
            str(json_filename), 
            model=model
        )

        if not ppt_path:
            return ResponseWrapper.error("生成PPT失败", 400)

        return ResponseWrapper.success({
            'message': 'PPT生成成功',
            'ppt_filename': os.path.basename(ppt_path)
        })

    except Exception as e:
        logger.error(f"Error generating PPT: {e}")
        return ResponseWrapper.error(f"生成PPT失败: {str(e)}", 500)


@video_bp.route('/download_ppt', methods=['GET'])
def download_ppt():
    filename = request.args.get('filename')
    if not filename:
        return ResponseWrapper.error("缺少文件名参数")

    ppt_path = Path(app.config['PPT_FOLDER']) / filename
    if not os.path.exists(ppt_path):
        return ResponseWrapper.error("文件不存在", 404)

    try:
        return send_file(ppt_path, as_attachment=True)
    except Exception as e:
        logger.error(f"Error downloading PPT: {e}")
        return ResponseWrapper.error(f"下载PPT失败: {str(e)}", 500)