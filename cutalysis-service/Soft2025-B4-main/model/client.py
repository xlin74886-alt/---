import os
import json
import requests
import logging
from typing import List, Dict, Any, Optional, Union, Callable

# 设置日志
logger = logging.getLogger(__name__)

class UnifiedModelClient:
    """统一的模型客户端，支持DeepSeek和Ollama模型"""
    
    def __init__(self, deepseek_api_key: str = None, ollama_base_url: str = "http://localhost:11434"):
        """
        初始化统一模型客户端
        
        Args:
            deepseek_api_key: DeepSeek API密钥
            ollama_base_url: Ollama服务器地址
        """
        self.deepseek_api_key = deepseek_api_key
        self.ollama_base_url = ollama_base_url.rstrip('/')
        
        # DeepSeek API 配置 - 初始化headers
        self._update_deepseek_headers()
        
        # 模型分类
        self.deepseek_models = ["deepseek-chat", "deepseek-reasoner"]
        self.ollama_models = ["qwen3", "llama3", "gemma", "mixtral"]  # 可根据需要添加更多
    
    def _update_deepseek_headers(self):
        """更新DeepSeek API请求头"""
        if self.deepseek_api_key:
            self.deepseek_headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.deepseek_api_key}"
            }
        else:
            self.deepseek_headers = {
                "Content-Type": "application/json"
            }
        
    def _is_deepseek_model(self, model_name: str) -> bool:
        """判断是否为DeepSeek模型"""
        return model_name in self.deepseek_models or "deepseek" in model_name.lower()
    
    def _is_ollama_model(self, model_name: str) -> bool:
        """判断是否为Ollama模型"""
        return model_name in self.ollama_models or not self._is_deepseek_model(model_name)
    
    def generate(
        self,
        model_name: str,
        prompt: str,
        system: str = None,
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
        context: Optional[List] = None,
        options: Optional[Dict] = None,
        stream: bool = False,
        callback: Optional[Callable] = None,
        response_format: Optional[Dict] = None
    ) -> Union[tuple, Dict]:
        """
        统一的生成接口
        
        Args:
            model_name: 模型名称
            prompt: 用户提示
            system: 系统提示
            temperature: 温度参数
            max_tokens: 最大token数
            context: 上下文（仅Ollama）
            options: 选项参数（仅Ollama）
            stream: 是否流式输出
            callback: 回调函数（仅Ollama）
            
        Returns:
            DeepSeek: API响应字典
            Ollama: (完整响应, 上下文) 元组
        """
        # 在统一入口处检查模型名称
        if not model_name or not model_name.strip():
            raise ValueError("模型名称不能为空")
        
        if self._is_deepseek_model(model_name):
            return self._deepseek_generate(
                model_name, prompt, system, temperature, max_tokens, stream
            )
        else:
            return self._ollama_generate(
                model_name, prompt, system, temperature, context, options, callback, stream
            )
    
    def _deepseek_generate(
        self,
        model_name: str,
        prompt: str,
        system: str = None,
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
        stream: bool = False
    ) -> Dict[str, Any]:
        """DeepSeek API生成"""
        if not self.deepseek_api_key:
            raise ValueError("DeepSeek API密钥未设置")
        
        url = "https://api.deepseek.com/chat/completions"
        
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})
        
        payload = {
            "model": model_name,
            "messages": messages,
            "temperature": temperature,
            "stream": stream
        }
        
        if max_tokens:
            payload["max_tokens"] = max_tokens
        
        try:
            response = requests.post(url, headers=self.deepseek_headers, json=payload)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"DeepSeek API请求失败: {str(e)}")
            raise
    
    def _ollama_generate(
        self,
        model_name: str,
        prompt: str,
        system: str = None,
        temperature: float = 1.0,
        context: Optional[List] = None,
        options: Optional[Dict] = None,
        callback: Optional[Callable] = None,
        stream: bool = False
    ) -> tuple:
        """Ollama生成"""
        try:
            url = f"{self.ollama_base_url}/api/generate"
            
            # 构建options
            if options is None:
                options = {}
            options["temperature"] = temperature
            
            payload = {
                "model": model_name,
                "prompt": prompt,
                "system": system,
                "context": context,
                "options": options
            }
            
            # 移除None值
            payload = {k: v for k, v in payload.items() if v is not None}
            
            with requests.post(url, json=payload, stream=stream) as response:
                response.raise_for_status()
                
                final_context = None
                full_response = ""
                
                for line in response.iter_lines():
                    if line:
                        chunk = json.loads(line)
                        
                        if callback:
                            callback(chunk)
                        else:
                            if not chunk.get("done"):
                                response_piece = chunk.get("response", "")
                                full_response += response_piece
                                if not stream:
                                    print(response_piece, end="", flush=True)
                        
                        if chunk.get("done"):
                            final_context = chunk.get("context")
                
                return full_response, final_context
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Ollama请求失败: {str(e)}")
            raise
    
    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: str = "deepseek-chat",
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
        stream: bool = False,
        response_format: Optional[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        """
        DeepSeek风格的对话API
        """
        if not self._is_deepseek_model(model):
            raise ValueError(f"chat_completion方法仅支持DeepSeek模型，当前模型: {model}")
        
        if not self.deepseek_api_key:
            raise ValueError("DeepSeek API密钥未设置")
        
        url = "https://api.deepseek.com/chat/completions"
        
        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "stream": stream
        }
        
        if max_tokens:
            payload["max_tokens"] = max_tokens
            
        if response_format:
            payload["response_format"] = response_format
        
        try:
            response = requests.post(url, headers=self.deepseek_headers, json=payload)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"DeepSeek API请求失败: {str(e)}")
            raise
    
    def reasoner_completion(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 1.0,
        max_tokens: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        使用推理模型(deepseek-reasoner)进行对话
        """
        return self.chat_completion(
            messages=messages,
            model="deepseek-reasoner",
            temperature=temperature,
            max_tokens=max_tokens
        )
    
    # Ollama管理方法
    def pull_model(self, model_name: str, insecure: bool = False, callback: Optional[Callable] = None):
        """拉取Ollama模型"""
        try:
            url = f"{self.ollama_base_url}/api/pull"
            payload = {
                "name": model_name,
                "insecure": insecure
            }
            
            with requests.post(url, json=payload, stream=True) as response:
                response.raise_for_status()
                
                for line in response.iter_lines():
                    if line:
                        chunk = json.loads(line)
                        
                        if callback:
                            callback(chunk)
                        else:
                            print(chunk.get('status', ''), end='', flush=True)
                            
                            if 'digest' in chunk:
                                print(f" - Digest: {chunk['digest']}", end='', flush=True)
                                print(f" - Total: {chunk['total']}", end='', flush=True)
                                print(f" - Completed: {chunk['completed']}", end='\n', flush=True)
                            else:
                                print()
                                
        except requests.exceptions.RequestException as e:
            logger.error(f"拉取模型失败: {str(e)}")
            raise
    
    def list_ollama_models(self) -> List[Dict]:
        """列出可用的Ollama模型"""
        try:
            response = requests.get(f"{self.ollama_base_url}/api/tags")
            response.raise_for_status()
            data = response.json()
            return data.get('models', [])
        except requests.exceptions.RequestException as e:
            logger.error(f"获取模型列表失败: {str(e)}")
            return []
    
    def delete_ollama_model(self, model_name: str) -> str:
        """删除Ollama模型"""
        try:
            url = f"{self.ollama_base_url}/api/delete"
            payload = {"name": model_name}
            response = requests.delete(url, json=payload)
            response.raise_for_status()
            return "删除成功"
        except requests.exceptions.RequestException as e:
            logger.error(f"删除模型失败: {str(e)}")
            raise
    
    def show_ollama_model(self, model_name: str) -> Dict:
        """显示Ollama模型信息"""
        try:
            url = f"{self.ollama_base_url}/api/show"
            payload = {"name": model_name}
            response = requests.post(url, json=payload)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"获取模型信息失败: {str(e)}")
            return {}
    
    def heartbeat(self) -> str:
        """检查Ollama服务状态"""
        try:
            url = f"{self.ollama_base_url}/"
            response = requests.head(url)
            response.raise_for_status()
            return "Ollama正在运行"
        except requests.exceptions.RequestException as e:
            return "Ollama未运行"

# 兼容性函数，保持与原有代码的兼容性
def create_client(deepseek_api_key: str = None, ollama_base_url: str = "http://localhost:11434") -> UnifiedModelClient:
    """创建统一客户端实例"""
    return UnifiedModelClient(deepseek_api_key, ollama_base_url)

# 全局客户端实例
_global_client = None

def get_global_client() -> UnifiedModelClient:
    """获取全局客户端实例"""
    global _global_client
    if _global_client is None:
        # 从环境变量获取API密钥（config.py会在初始化时设置全局客户端）
        deepseek_key = os.environ.get('DEEPSEEK_API_KEY')
        ollama_url = os.environ.get('OLLAMA_HOST', 'http://localhost:11434')
        _global_client = UnifiedModelClient(deepseek_key, ollama_url)
    return _global_client

def set_global_client(client: UnifiedModelClient):
    """设置全局客户端实例"""
    global _global_client
    _global_client = client

# 便捷函数，与原有Ollama客户端API兼容
def generate(model_name: str, prompt: str, system=None, template=None, context=None, options=None, callback=None, stream=False, response_format=None):
    """兼容原有generate函数"""
    client = get_global_client()
    return client.generate(
        model_name=model_name,
        prompt=prompt,
        system=system,
        context=context,
        options=options,
        callback=callback,
        stream=stream,
        response_format=response_format
    )

def pull(model_name: str, insecure=False, callback=None):
    """兼容原有pull函数"""
    client = get_global_client()
    return client.pull_model(model_name, insecure, callback)

def list_models():
    """兼容原有list函数"""
    client = get_global_client()
    return client.list_ollama_models()

def delete(model_name: str):
    """兼容原有delete函数"""
    client = get_global_client()
    return client.delete_ollama_model(model_name)

def show(model_name: str):
    """兼容原有show函数"""
    client = get_global_client()
    return client.show_ollama_model(model_name)

def heartbeat():
    """兼容原有heartbeat函数"""
    client = get_global_client()
    return client.heartbeat() 