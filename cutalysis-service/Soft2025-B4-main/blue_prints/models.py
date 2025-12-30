import logging
from flask import Blueprint, request, current_app as app

from model.config import get_config, ModelConfig
from utils.result import ResponseWrapper

models_bp = Blueprint('models', __name__, url_prefix='/models')

logger = logging.getLogger(__name__)

config = get_config()

@models_bp.route('/config', methods=['GET'])
def get_model_config():
    """获取当前模型配置"""
    try:
        # 安全地返回配置信息（隐藏API密钥的大部分内容）
        api_key_display = None
        if config.deepseek_api_key:
            if config.deepseek_api_key == "your-deepseek-api-key-here":
                api_key_display = "未设置"
            else:
                api_key_display = config.deepseek_api_key[:10] + "..." + config.deepseek_api_key[-5:]

        return ResponseWrapper.success({
            'deepseek_api_key': api_key_display,
            'deepseek_api_key_set': bool(config.deepseek_api_key and
                                         config.deepseek_api_key != "your-deepseek-api-key-here"),
            'ollama_host': config.ollama_base_url,
            'ollama_status': config.client.heartbeat(),
            'available_models': list(config.list_available_models().keys())
        })
    except Exception as e:
        logger.error(f"获取配置失败: {str(e)}")
        return ResponseWrapper.error(f"获取配置失败: {str(e)}")


@models_bp.route('/config', methods=['POST'])
def update_model_config():
    """更新模型配置"""
    try:
        data = request.get_json()

        if not data:
            return ResponseWrapper.error("请求数据为空")

        updated = False

        # 更新DeepSeek API密钥
        if 'deepseek_api_key' in data:
            api_key = data['deepseek_api_key'].strip()
            if api_key:
                # 更新配置
                config.set_deepseek_api_key(api_key)
                # 同时更新类变量（用于持久化）
                ModelConfig.DEEPSEEK_API_KEY = api_key
                updated = True
                logger.info("DeepSeek API密钥已更新")

        # 更新Ollama主机地址
        if 'ollama_host' in data:
            ollama_host = data['ollama_host'].strip()
            if ollama_host:
                config.set_ollama_url(ollama_host)
                ModelConfig.OLLAMA_HOST = ollama_host
                updated = True
                logger.info(f"Ollama主机地址已更新为: {ollama_host}")

        if updated:
            return ResponseWrapper.success({
                'message': '配置更新成功',
                'config': {
                    'deepseek_api_key_set': bool(config.deepseek_api_key and
                                                 config.deepseek_api_key != "your-deepseek-api-key-here"),
                    'ollama_host': config.ollama_base_url,
                    'ollama_status': config.client.heartbeat()
                }
            })
        else:
            return ResponseWrapper.error("没有提供有效的配置参数")

    except Exception as e:
        logger.error(f"更新配置失败: {str(e)}")
        return ResponseWrapper.error(f"更新配置失败: {str(e)}")


@models_bp.route('/status', methods=['GET'])
def get_models_status():
    """获取所有模型的状态概览"""
    try:

        # DeepSeek状态
        deepseek_status = {
            'api_key_set': bool(config.deepseek_api_key and
                                config.deepseek_api_key != "your-deepseek-api-key-here"),
            'models': ['deepseek-chat', 'deepseek-reasoner']
        }

        # Ollama状态
        ollama_status = {
            'service_running': '正在运行' in config.client.heartbeat(),
            'host': config.ollama_base_url,
            'models': []
        }

        try:
            ollama_status['local_models'] = [model['name'] for model in config.client.list_ollama_models()]
        except:
            pass

        return ResponseWrapper.success({
            'deepseek': deepseek_status,
            'ollama': ollama_status,
            'summary': {
                'total_available': len([m for m in config.list_available_models().keys()]),
                'deepseek_ready': deepseek_status['api_key_set'],
                'ollama_ready': ollama_status['service_running']
            }
        })
    except Exception as e:
        logger.error(f"获取模型状态失败: {str(e)}")
        return ResponseWrapper.error(f"获取模型状态失败: {str(e)}")


@models_bp.route('/default', methods=['GET'])
def get_default_model():
    """获取当前默认模型"""
    try:
        return ResponseWrapper.success({
            'default_model': config.default_model,
            'model_info': config.get_model_info(config.default_model),
            'is_available': config.is_model_available(config.default_model)
        })
    except Exception as e:
        logger.error(f"获取默认模型失败: {str(e)}")
        return ResponseWrapper.error(f"获取默认模型失败: {str(e)}")


@models_bp.route('/default', methods=['POST'])
def set_default_model():
    """设置默认模型"""
    try:
        data = request.get_json()

        if not data or 'model_name' not in data:
            return ResponseWrapper.error("请提供模型名称")

        model_name = data['model_name']

        if not config.is_model_available(model_name):
            return ResponseWrapper.error(f"模型 {model_name} 不可用")

        # 测试模型是否真的可以使用
        model_info = config.get_model_info(model_name)
        if model_info['type'] == 'deepseek':
            if not (config.deepseek_api_key and config.deepseek_api_key != "your-deepseek-api-key-here"):
                return ResponseWrapper.error(f"DeepSeek模型需要设置API密钥")
        else:
            try:
                heartbeat = config.client.heartbeat()
                if '正在运行' not in heartbeat:
                    return ResponseWrapper.error(f"Ollama服务未运行，无法使用模型 {model_name}")
            except:
                return ResponseWrapper.error(f"无法连接到Ollama服务")

        config.default_model = model_name  # 同步更新app属性
        logger.info(f"默认模型已切换为: {model_name}")

        return ResponseWrapper.success({
            'message': f'默认模型已切换为 {model_name}',
            'default_model': config.default_model,
            'model_info': config.get_model_info(model_name)
        })

    except Exception as e:
        logger.error(f"设置默认模型失败: {str(e)}")
        return ResponseWrapper.error(f"设置默认模型失败: {str(e)}")


@models_bp.route('/switch', methods=['POST'])
def switch_model_for_task():
    """为特定任务切换模型"""
    try:
        data = request.get_json()

        if not data or 'model_name' not in data:
            return ResponseWrapper.error("请提供模型名称")

        model_name = data['model_name']
        task_type = data.get('task_type')  # 任务类型：summary, extract, translate等


        if not config.is_model_available(model_name):
            return ResponseWrapper.error(f"模型 {model_name} 不可用")

        # 测试模型是否真的可以使用
        model_info = config.get_model_info(model_name)
        if model_info['type'] == 'deepseek':
            if not (config.deepseek_api_key and config.deepseek_api_key != "your-deepseek-api-key-here"):
                return ResponseWrapper.error(f"DeepSeek模型需要设置API密钥")
        else:
            try:
                heartbeat = config.client.heartbeat()
                if '正在运行' not in heartbeat:
                    return ResponseWrapper.error(f"Ollama服务未运行，无法使用模型 {model_name}")
            except:
                return ResponseWrapper.error(f"无法连接到Ollama服务")

        # 根据任务类型设置模型
        if task_type:
            config.model_settings[task_type] = model_name
            logger.info(f"任务类型 {task_type} 的模型已切换为: {model_name}")
        else:
            # 如果没有指定任务类型，设置为默认模型
            config.default_model = model_name
            logger.info(f"默认模型已切换为: {model_name}")

        return ResponseWrapper.success({
            'message': f'模型已切换为 {model_name}',
            'model_name': model_name,
            'task_type': task_type,
            'model_info': config.get_model_info(model_name)
        })

    except Exception as e:
        logger.error(f"切换模型失败: {str(e)}")
        return ResponseWrapper.error(f"切换模型失败: {str(e)}")


@models_bp.route('/settings', methods=['GET'])
def get_model_settings():
    """获取模型设置"""
    try:
        settings = {
            'default_model': config.default_model,
            'task_specific_models': getattr(config, 'model_settings', {}),
            'available_models': config.list_available_models()
        }
        
        return ResponseWrapper.success(settings)
    except Exception as e:
        logger.error(f"获取模型设置失败: {str(e)}")
        return ResponseWrapper.error(f"获取模型设置失败: {str(e)}")