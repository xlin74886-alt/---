from flask_redis.client import FlaskRedis

from service import task_service
from service.audio_service import audio_service
from service.ppt_service import ppt_service
from utils.result import ResponseWrapper

# 标准库导入
import logging
from pathlib import Path
import subprocess

# 第三方库导入
from flask import Flask, request, jsonify
from flask_cors import CORS
from gevent.pywsgi import WSGIServer

# 初始化Flask应用
app = Flask(__name__)

# 配置 CORS
CORS(app, resources={
    r"/*": {
        "origins": "*",  # 允许所有来源
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],  # 允许的请求方法
        "allow_headers": ["Content-Type", "Authorization"]  # 允许的请求头
    }
})

# 路径配置
PROJECT_ROOT = Path(__file__).parent.absolute()
OUTPUT_DIR = PROJECT_ROOT / "user_data"  # 更安全的存储位置

# 应用配置
app.config['UPLOAD_FOLDER'] = OUTPUT_DIR / 'uploads'
app.config['OUTPUT_FOLDER'] = OUTPUT_DIR / 'output'
app.config['CACHE_FOLDER'] = OUTPUT_DIR / 'cache'
app.config['PPT_FOLDER'] = OUTPUT_DIR / 'PPT'
app.config['MAX_CONTENT_LENGTH'] = 1024 * 1024 * 500  # 500MB限制
app.config['ALLOWED_EXTENSIONS'] = {'mp4', 'mov', 'avi', 'mkv'}
app.config['REDIS_URL'] = "redis://localhost:6379/0" # redis address

# 创建必要的目录
for folder in [app.config['UPLOAD_FOLDER'], app.config['OUTPUT_FOLDER'], 
               app.config['PPT_FOLDER'], app.config['CACHE_FOLDER']]:
    folder.mkdir(parents=True, exist_ok=True)

logger = logging.getLogger(__name__)
redis_client = FlaskRedis(app)

task_service.task_service = task_service.TaskService(
    app,
    redis_client,
    audio_service,
    ppt_service
)

# 适配浏览器预检机制
@app.before_request
def handle_options():
    if request.method == 'OPTIONS':
        response = jsonify({'status': 'ok'})
        response.headers.set('Access-Control-Allow-Origin', '*')
        response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        return response
    return None

@app.route('/')
def index():
    return ResponseWrapper.success("hello")

from blue_prints.models import models_bp
from blue_prints.task import task_bp
from blue_prints.video import video_bp
from blue_prints.user import user_bp
from blue_prints.group import group_bp
from blue_prints.group_course import group_course_bp
from blue_prints.knowledge_base import knowledge_base_bp

app.register_blueprint(models_bp)
app.register_blueprint(task_bp)
app.register_blueprint(video_bp)
app.register_blueprint(user_bp)
app.register_blueprint(group_bp)
app.register_blueprint(group_course_bp)
app.register_blueprint(knowledge_base_bp)

if __name__ == '__main__':
    # 启动Redis服务
    try:
        subprocess.Popen(["start", "cmd", "/k", "redis-server"], shell=True)
        print("Redis服务已启动")
    except subprocess.TimeoutExpired:
        print("启动Redis服务超时")
        exit(1)
    except FileNotFoundError:
        print("未找到redis-server，请确保Redis已安装")
        exit(1)
    except Exception as e:
        print(f"启动Redis服务时出错: {e}")
        exit(1)

    # 启动Ollama服务
    try:
        subprocess.Popen(["start", "cmd", "/k", "ollama serve"], shell=True)
        print("Ollama服务已启动")
    except subprocess.TimeoutExpired:
        print("启动Ollama服务超时")
        exit(1)
    except FileNotFoundError:
        print("未找到ollama，请确保Ollama已安装")
        exit(1)
    except Exception as e:
        print(f"启动Ollama服务时出错: {e}")
        exit(1)
    
    # 使用 gevent 的 WSGI 服务器
    http_server = WSGIServer(('0.0.0.0', 5000), app)
    print('Server started on http://127.0.0.1:5000')
    http_server.serve_forever()