# 标准库导入
import queue
import threading
import time
import uuid as uuid_lib
import pickle
import json
import logging
from datetime import timedelta
from pathlib import Path

from model.config import get_config
# 本地模块导入
from utils.bucket import rag_Bucket
from utils.df import summaryFromText, extractFromText, syllabusFromText, translateText

class TaskStatus:
    """任务状态枚举"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"

def _serialize_task(task_data):
    """序列化任务数据"""
    return pickle.dumps(task_data)


def _deserialize_task(task_data):
    """反序列化任务数据"""
    return pickle.loads(task_data) if task_data else None


def _get_task_key(task_id):
    """获取任务在Redis中的键名"""
    return f"task:{task_id}"


class TaskService:
    def __init__(self,
                 app,
                 redis_client,
                 audio_service,
                 ppt_service
                 ):
        self.app = app
        self.redis_client = redis_client
        self.audio_service = audio_service
        self.ppt_service = ppt_service
        self.model_config = get_config()

        self.task_queue = queue.Queue()
        self.worker_thread = None
        self.worker_lock = threading.Lock()
        self.expiration_time = timedelta(hours=1)

    def process_tasks(self, uuid: str):
        while not self.task_queue.empty():
            try:
                task_id, task_type, video_path = self.task_queue.get_nowait()
                # 更新任务状态为处理中
                task_key = _get_task_key(task_id)
                task_data = _deserialize_task(self.redis_client.get(task_key))
                if task_data:
                    task_data[task_type]['status'] = TaskStatus.PROCESSING
                    self.redis_client.setex(
                        task_key,
                        self.expiration_time,
                        _serialize_task(task_data)
                    )

                try:
                    result = self._process_subtitle(video_path, uuid) if task_type == 'subtitle' else getattr(self, '_process_' + task_type)(video_path)

                    # 更新任务状态和结果
                    task_data = _deserialize_task(self.redis_client.get(task_key))
                    if task_data:
                        task_data[task_type].update({
                            'status': TaskStatus.COMPLETED,
                            'result': result
                        })
                        self.redis_client.setex(
                            task_key,
                            self.expiration_time,
                            _serialize_task(task_data)
                        )
                except Exception as e:
                    logging.error(f"Error processing task {task_id} {task_type}: {e}")
                    task_data = _deserialize_task(self.redis_client.get(task_key))
                    if task_data:
                        task_data[task_type].update({
                            'status': TaskStatus.FAILED,
                            'error': str(e)
                        })
                        self.redis_client.setex(
                            task_key,
                            self.expiration_time,
                            _serialize_task(task_data)
                        )

                self.task_queue.task_done()
            except queue.Empty:
                # Race condition: queue became empty between the `while` check and `get_nowait`.
                # The loop will now terminate as intended.
                break
            except Exception as e:
                logging.error(f"Worker error: {e}")
                time.sleep(1)

        # Worker finished, clear the thread reference so a new one can be started.
        with self.worker_lock:
            self.worker_thread = None

    def create_task(self, video_path, uuid):
        # 检查是否已有同名视频的任务
        for task_key in self.redis_client.keys("task:*"):
            task_data = _deserialize_task(self.redis_client.get(task_key))
            if task_data and task_data.get('video_path') == str(video_path):
                # 将字节类型的键转换为字符串
                task_key_str = task_key.decode('utf-8') if isinstance(task_key, bytes) else task_key
                return task_key_str.split(':')[1]

        task_id = str(uuid_lib.uuid4())
        task_data = {
            'video_path': str(video_path),
            'subtitle': {'status': TaskStatus.PENDING},
            'summary': {'status': TaskStatus.PENDING},
            'extract': {'status': TaskStatus.PENDING},
            'syllabus': {'status': TaskStatus.PENDING},
            'translation_en': {'status': TaskStatus.PENDING},
            'translation_ja': {'status': TaskStatus.PENDING},
            'ppt': {'status': TaskStatus.PENDING}
        }
        
        # 存储任务数据到Redis
        task_key = _get_task_key(task_id)
        self.redis_client.setex(
            task_key,
            self.expiration_time,
            _serialize_task(task_data)
        )

        # 按顺序添加任务
        self.task_queue.put((task_id, 'subtitle', video_path))
        self.task_queue.put((task_id, 'summary', video_path))
        self.task_queue.put((task_id, 'extract', video_path))
        self.task_queue.put((task_id, 'syllabus', video_path))
        self.task_queue.put((task_id, 'ppt', video_path))
        self.task_queue.put((task_id, 'translation_en', video_path))
        self.task_queue.put((task_id, 'translation_ja', video_path))

        with self.worker_lock:
            if self.worker_thread is None or not self.worker_thread.is_alive():
                self.worker_thread = threading.Thread(target=self.process_tasks, args=(uuid,), daemon=True)
                self.worker_thread.start()
        
        return task_id

    def get_task_status(self, task_id):
        task_key = _get_task_key(task_id)
        task_data = _deserialize_task(self.redis_client.get(task_key))
        return task_data

    def _process_subtitle(self, video_path, uuid):
        output_dir = Path(self.app.config['OUTPUT_FOLDER'])
        audio_path = self.audio_service.extract_audio(video_path, output_dir)
        if audio_path is None:
            raise Exception("视频中没有检测到音频")

        # 获取字幕纠错任务应该使用的模型
        correction_model = self.model_config.get_model_for_task('subtitle')
        transcript = self.audio_service.transcribe(audio_path, correction_model=correction_model)
        if transcript is None:
            raise Exception("无法生成可靠的字幕")

        segments = transcript.segments
        if not segments:
            raise Exception("没有可用的字幕数据")

        results = {
            "transcript": {
                "text": transcript.text if transcript else None,
                "segments": transcript.segments if transcript else None
            } if transcript else None
        }

        # 生成json文件
        json_filename = Path(video_path).stem + ".json"
        with open(output_dir / json_filename, "w", encoding='utf-8') as f:
            json.dump(results, f, indent=2, ensure_ascii=False)

        # 生成txt字幕文件
        txt_filename = Path(video_path).stem + ".txt"
        txt_file_path = output_dir / txt_filename
        with open(txt_file_path, "w", encoding='utf-8') as f:
            for segment in segments:
                start_time = timedelta(seconds=int(float(segment['start'])))
                end_time = timedelta(seconds=int(float(segment['end'])))
                start_str = f"{start_time.seconds//60:02d}:{start_time.seconds%60:02d}"
                end_str = f"{end_time.seconds//60:02d}:{end_time.seconds%60:02d}"
                f.write(f"{start_str} {end_str} {segment['text']}\n")

        # 文件写入完成后，上传到R2存储
        try:
            path = str(uuid) + "/" + str(txt_filename)
            # 以UTF-8编码读取文件内容
            with open(txt_file_path, 'r', encoding='utf-8') as f:
                file_content = f.read()
            
            # 将文本内容编码为UTF-8字节流后上传
            if rag_Bucket.set_obj(file_content.encode('utf-8'), path):
                logging.info(f"Successfully uploaded subtitle file to R2: {path}")
            else:
                raise Exception("上传字幕文件到R2失败")

            import requests
            response = requests.patch(
                f"https://api.cloudflare.com/client/v4/accounts/{rag_Bucket.account_id}/autorag/rags/{rag_Bucket.id}/sync",
                headers={
                    "Authorization": f"Bearer {rag_Bucket.token}",
                    "Content-Type": "application/json"
                }
            )            
            if not response.ok:
                raise Exception("同步索引失败")
        except Exception as e:
            logging.error(f"Error uploading subtitle to R2 or syncing index: {e}")
            # 继续执行，不因为上传失败而中断整个字幕生成过程
            pass

        return results

    def _process_summary(self, video_path):
        json_filename = Path(self.app.config['OUTPUT_FOLDER']) / f"{Path(video_path).stem}.json"
        if not json_filename.exists():
            raise Exception("字幕文件不存在")

        # 获取summary任务应该使用的模型
        model = self.model_config.get_model_for_task('summary')
        return summaryFromText(str(json_filename), model=model)

    def _process_extract(self, video_path):
        json_filename = Path(self.app.config['OUTPUT_FOLDER']) / f"{Path(video_path).stem}.json"
        if not json_filename.exists():
            raise Exception("字幕文件不存在")

        # 获取extract任务应该使用的模型
        model = self.model_config.get_model_for_task('extract')
        return extractFromText(str(json_filename), model=model)

    def _process_syllabus(self, video_path):
        json_filename = Path(self.app.config['OUTPUT_FOLDER']) / f"{Path(video_path).stem}.json"
        if not json_filename.exists():
            raise Exception("字幕文件不存在")

        # 获取syllabus任务应该使用的模型
        model = self.model_config.get_model_for_task('syllabus')
        return syllabusFromText(str(json_filename), model=model)

    def _translation(self, video_path, target_language):
        json_filename = Path(self.app.config['OUTPUT_FOLDER']) / f"{Path(video_path).stem}.json"
        if not json_filename.exists():
            raise Exception("字幕文件不存在")

        with open(json_filename, "r", encoding='utf-8') as f:
            subtitle = json.load(f)

        # 转换文本为指定格式，使用OrderedDict保持顺序
        from collections import OrderedDict
        texts = OrderedDict()
        for i, segment in enumerate(subtitle["transcript"]["segments"]):
            texts[str(i)] = segment["text"].strip()

        # 将字典转换为JSON字符串
        texts = json.dumps(texts, ensure_ascii=False)

        # 获取translate任务应该使用的模型
        model = self.model_config.get_model_for_task('translate')
        # 翻译文本
        result = translateText(texts, target_language, model=model)

        return result

    def _process_translation_en(self, video_path):
        self._translation(video_path, "en")

    def _process_translation_ja(self, video_path):
        self._translation(video_path, "ja")

    def _process_ppt(self, video_path):
        json_filename = Path(self.app.config['OUTPUT_FOLDER']) / f"{Path(video_path).stem}.json"

        if not json_filename.exists():
            raise Exception("字幕文件不存在")

        # 获取translate任务应该使用的模型
        model = self.model_config.get_model_for_task('ppt')

        return f"/download_ppt?filename={self.ppt_service.generate_ppt(str(json_filename), model=model)}"

task_service: TaskService = None # type: ignore