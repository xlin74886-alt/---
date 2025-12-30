import json
import os
from pathlib import Path
import pickle

from flask import Blueprint, request, current_app as app
# from werkzeug.utils import secure_filename

from service.task_service import TaskStatus, task_service
from utils.result import ResponseWrapper


task_bp = Blueprint('task', __name__, url_prefix='/')

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

@task_bp.route('/process_video', methods=['POST'])
def process_video():
    if 'file' not in request.files:
        return ResponseWrapper.error("没有选择文件")

    file = request.files['file']
    uuid = request.form.get('uuid')
    if file.filename == '':
        return ResponseWrapper.error("文件名为空")

    if file and allowed_file(file.filename):
        # 保存上传文件
        filename = str(file.filename)
        video_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        print(f"保存文件到: {video_path}")
        file.save(video_path)

        # 创建处理任务
        task_id = task_service.create_task(video_path, uuid)

        return ResponseWrapper.success({
            "task_id": task_id,
            "filename": filename
        })
    else:
        return ResponseWrapper.error("文件类型不支持")


@task_bp.route('/task_status/<task_id>', methods=['GET'])
def get_task_status(task_id):
    task_data = task_service.get_task_status(task_id)
    if not task_data:
        return ResponseWrapper.error("任务不存在", 404)

    # 排除视频名称和翻译任务，只返回其他任务状态
    result = {
        "status": {
            'subtitle': task_data.get('subtitle', {}).get('status'),
            'summary': task_data.get('summary', {}).get('status'),
            'extract': task_data.get('extract', {}).get('status'),
            'syllabus': task_data.get('syllabus', {}).get('status'),
            'ppt': task_data.get('ppt', {}).get('status')
        }
    }
    return ResponseWrapper.success(result)


@task_bp.route('/task_result/<task_id>', methods=['GET'])
def get_task_result(task_id):
    task_status = task_service.get_task_status(task_id)
    if not task_status:
        return ResponseWrapper.error("任务不存在", 404)

    # 确保返回的是字典类型
    if isinstance(task_status, str):
        try:
            task_status = json.loads(task_status)
        except json.JSONDecodeError:
            return ResponseWrapper.error("任务数据格式错误", 500)

    # 获取所有已完成任务的结果
    results = {}
    for task_type in ['subtitle', 'summary', 'extract', 'syllabus', 'ppt']:
        task_data = task_status.get(task_type, {})
        if isinstance(task_data, dict) and task_data.get('status') == TaskStatus.COMPLETED:
            results[task_type] = task_data.get('result')

    if not results:
        return ResponseWrapper.error("暂无已完成的任务", 400)

    return ResponseWrapper.success(results)


# ==============================================
# 上传文件API接口
# ============================================== 
@task_bp.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return ResponseWrapper.error("没有选择文件")

    file = request.files['file']
    if file.filename == '':
        return ResponseWrapper.error("文件名为空")

    if file and allowed_file(file.filename):
        # 保存上传文件
        filename = file.filename # type: ignore
        video_path = os.path.join(app.config['UPLOAD_FOLDER'], str(filename))
        file.save(video_path)

        return ResponseWrapper.success({
            "filename": filename
        })
    else:
        return ResponseWrapper.error("文件类型不支持")


@task_bp.route('/exist', methods=['GET'])
def get_exist():
    filename = request.args.get('filename')
    if not filename:
        return ResponseWrapper.error("缺少文件名参数")

    video_path = Path(app.config['UPLOAD_FOLDER']) / filename
    exist = os.path.exists(video_path)

    # 查找该文件是否有任务
    task_id = None
    def _deserialize_task(task_data):
        """反序列化任务数据"""
        return pickle.loads(task_data) if task_data else None
    for task_key in task_service.redis_client.keys("task:*"):
        task_data = _deserialize_task(task_service.redis_client.get(task_key))
        if task_data and task_data.get('video_path') == str(video_path):
            task_id = task_key.decode().split(':')[1]
            break

    return ResponseWrapper.success({
        "exist": exist,
        "task_id": task_id
    })