import os
from .client import UnifiedModelClient, set_global_client

class ModelConfig:
    """模型配置管理类"""
    
    # ========== 配置区域 ==========
    # 在这里直接设置你的API密钥和配置
    DEEPSEEK_API_KEY = "sk-8d668e0190754ae6a3a56f9923913787"  # 在这里填入你的DeepSeek API密钥
    OLLAMA_HOST = "http://localhost:11434"            # Ollama服务器地址
    
    # 如果不想在代码中硬编码API密钥，可以设为None，系统会从环境变量读取
    # DEEPSEEK_API_KEY = None
    # =============================
    
    def __init__(self, default_model, model_settings):
        self.default_model = default_model
        self.model_settings = model_settings

        # 优先使用类中设置的值，如果为None则从环境变量读取
        self.deepseek_api_key = (
            self.DEEPSEEK_API_KEY if self.DEEPSEEK_API_KEY and self.DEEPSEEK_API_KEY != "your-deepseek-api-key-here"
            else os.environ.get('DEEPSEEK_API_KEY')
        )
        self.ollama_base_url = self.OLLAMA_HOST or os.environ.get('OLLAMA_HOST', 'http://localhost:11434')
        
        # 将配置设置到环境变量中，以便client模块可以访问
        if self.deepseek_api_key:
            os.environ['DEEPSEEK_API_KEY'] = self.deepseek_api_key
        if self.ollama_base_url:
            os.environ['OLLAMA_HOST'] = self.ollama_base_url
        
        # 可用模型配置
        self.available_models = {
            # DeepSeek模型
            'deepseek-chat': {
                'type': 'deepseek',
                'description': 'DeepSeek对话模型',
                'supports_system': True,
            },
            'deepseek-reasoner': {
                'type': 'deepseek', 
                'description': 'DeepSeek推理模型',
                'supports_system': True,
            },
            # Ollama模型
            'qwen3': {
                'type': 'ollama',
                'real_name': 'qwen3:latest',  # 映射到实际的模型名称
                'description': 'Qwen3模型',
                'supports_system': True,
                'default_options': {
                    "num_ctx": 4096
                }
            },
            'qwen3:latest': {
                'type': 'ollama',
                'description': 'Qwen3最新版本',
                'supports_system': True,
                'default_options': {
                    "num_ctx": 4096
                }
            },
            'qwen3:8b': {
                'type': 'ollama',
                'description': 'Qwen3 8B版本',
                'supports_system': True,
                'default_options': {
                    "num_ctx": 4096
                }
            }
            # 'llama3': {
            #     'type': 'ollama',
            #     'description': 'Llama3模型',
            #     'supports_system': True,
            #     'default_options': {
            #         "num_ctx": 2048
            #     }
            # },
            # 'gemma': {
            #     'type': 'ollama',
            #     'description': 'Gemma模型',
            #     'supports_system': False,
            #     'default_options': {
            #         "num_ctx": 2048
            #     }
            # }
        }
        
        # 初始化客户端
        self.client = UnifiedModelClient(
            deepseek_api_key=str(self.deepseek_api_key),
            ollama_base_url=self.ollama_base_url
        )
        
        # 设置为全局客户端
        set_global_client(self.client)
    
    def set_deepseek_api_key(self, api_key: str):
        """设置DeepSeek API密钥"""
        self.deepseek_api_key = api_key
        self.client = UnifiedModelClient(
            deepseek_api_key=self.deepseek_api_key,
            ollama_base_url=self.ollama_base_url
        )
        set_global_client(self.client)
    
    def set_ollama_url(self, url: str):
        """设置Ollama服务器地址"""
        self.ollama_base_url = url
        self.client = UnifiedModelClient(
            deepseek_api_key=self.deepseek_api_key, # type: ignore
            ollama_base_url=self.ollama_base_url
        )
        set_global_client(self.client)
    
    def get_model_info(self, model_name: str) -> dict:
        """获取模型信息"""
        return self.available_models.get(model_name, {})
    
    def list_available_models(self) -> dict:
        """列出所有可用模型"""
        return self.available_models
    
    def is_model_available(self, model_name: str) -> bool:
        """检查模型是否可用"""
        return model_name in self.available_models
    
    def get_default_options(self, model_name: str) -> dict:
        """获取模型的默认选项"""
        model_info = self.get_model_info(model_name)
        return model_info.get('default_options', {})

    def get_model_for_task(self, task_type: str) -> str:
        """获取指定任务类型应该使用的模型"""
        # 尝试获取特定任务类型的模型设置
        model = self.model_settings.get(task_type)
        if model:
            return model

        # 回退到默认模型
        return self.default_model

    def set_model_for_task(self, task_type: str, model: str):
        self.model_settings[task_type] = model
    
    @classmethod
    def set_api_key_in_class(cls, api_key: str):
        """直接在类中设置API密钥（方便动态配置）"""
        cls.DEEPSEEK_API_KEY = api_key
    
    @classmethod
    def set_ollama_host_in_class(cls, host: str):
        """直接在类中设置Ollama主机地址"""
        cls.OLLAMA_HOST = host

# 全局配置实例
_global_config = None

def get_config() -> ModelConfig:
    """获取全局配置实例"""
    global _global_config
    if _global_config is None:
        _global_config = ModelConfig(
            default_model='deepseek-chat',
            model_settings={}
        )
    return _global_config

def init_config(deepseek_api_key: str = None, ollama_url: str = None): # type: ignore
    """初始化配置"""
    global _global_config
    _global_config = ModelConfig(
        default_model='deepseek-chat',
        model_settings={}
    )
    
    if deepseek_api_key:
        _global_config.set_deepseek_api_key(deepseek_api_key)
    
    if ollama_url:
        _global_config.set_ollama_url(ollama_url)
    
    return _global_config 