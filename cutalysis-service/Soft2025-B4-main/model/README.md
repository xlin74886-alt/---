# 统一模型客户端

这个模块提供了一个统一的接口来调用不同的AI模型，包括DeepSeek API和Ollama本地模型。

## 特性

- 🔄 **统一接口**: 通过一个客户端调用不同类型的模型
- 🎯 **自动识别**: 根据模型名称自动选择合适的API
- ⚙️ **配置管理**: 简单的配置管理系统
- 🔌 **向后兼容**: 与原有代码完全兼容
- 📊 **响应处理**: 自动处理不同模型的响应格式

## 支持的模型

### DeepSeek 模型

- `deepseek-chat`: DeepSeek对话模型
- `deepseek-reasoner`: DeepSeek推理模型

### Ollama 模型

- `qwen3`: Qwen3模型
- `llama3`: Llama3模型
- `gemma`: Gemma模型
- 以及其他自定义Ollama模型

## 快速开始

### 1. 基本使用

```python
from model.client import UnifiedModelClient

# 创建客户端
client = UnifiedModelClient(
    deepseek_api_key="your-deepseek-api-key",  # 可选，用于DeepSeek模型
    ollama_base_url="http://localhost:11434"   # Ollama服务器地址
)

# 使用Ollama模型
response = client.generate(
    model_name="qwen3",
    prompt="解释什么是人工智能",
    system="你是一个专业的AI助手"
)

# 使用DeepSeek模型
response = client.generate(
    model_name="deepseek-chat",
    prompt="解释什么是机器学习",
    system="你是一个专业的AI助手"
)
```

### 2. 使用配置管理

```python
from model.config import init_config, get_config

# 初始化配置
config = init_config(
    deepseek_api_key="your-api-key",
    ollama_url="http://localhost:11434"
)

# 获取客户端
client = config.client

# 查看可用模型
models = config.list_available_models()
print(models)
```

### 3. 在prompts.py中使用

由于统一客户端与原有接口兼容，现有的 `prompts.py`函数可以直接使用：

```python
from helpers.prompts import extractConcepts, graphPrompt, contextSummary

# 使用Ollama模型
concepts = extractConcepts("人工智能的发展历程", model="qwen3")

# 使用DeepSeek模型
concepts = extractConcepts("机器学习的基本概念", model="deepseek-chat")

# 生成关系图谱
relationships = graphPrompt("深度学习和神经网络的关系", model="deepseek-chat")

# 生成摘要
summary = contextSummary("视频字幕内容...", model="qwen3")
```

## 配置设置

### 方法1：直接在config.py中设置（推荐）

打开 `model/config.py`文件，在配置区域设置你的API密钥：

```python
class ModelConfig:
    # ========== 配置区域 ==========
    DEEPSEEK_API_KEY = "sk-your-actual-api-key-here"  # 填入你的DeepSeek API密钥
    OLLAMA_HOST = "http://localhost:11434"             # Ollama服务器地址
    # =============================
```

### 方法2：使用本地配置文件制 `config_example.py`为 `config_local.py`：

```bash
cp model/config_example.py model/config_local.py
```

2. 在 `config_local.py`中填入你的配置：

```python
DEEPSEEK_API_KEY = "sk-your-actual-api-key-here"
OLLAMA_HOST = "http://localhost:11434"
```

3. 在你的代码中使用：

```python
from model.config_local import DEEPSEEK_API_KEY, OLLAMA_HOST
from model.config import ModelConfig

ModelConfig.set_api_key_in_class(DEEPSEEK_API_KEY)
ModelConfig.set_ollama_host_in_class(OLLAMA_HOST)
```

### 方法2：通过环境变量（备选）

```bash
# DeepSeek API密钥
export DEEPSEEK_API_KEY="your-deepseek-api-key"

# Ollama服务器地址（可选，默认为localhost:11434）
export OLLAMA_HOST="http://localhost:11434"
```

### 配置优先级

配置的优先级如下（从高到低）：
1. **config.py 中的类变量设置** （推荐）
2. **环境变量设置**
3. **默认值**

当你在 `config.py` 中设置API密钥后，系统会自动将其同步到环境变量中，确保客户端能正确获取到配置。

### 测试配置

运行以下脚本来测试你的配置是否正确：

```bash
# 检查配置状态
python check_config.py

# 测试配置优先级
python test_config.py
```

## API 参考

### UnifiedModelClient

#### 构造函数

```python
UnifiedModelClient(deepseek_api_key=None, ollama_base_url="http://localhost:11434")
```

#### 主要方法

##### generate()

统一的生成接口

```python
generate(
    model_name: str,           # 模型名称
    prompt: str,              # 用户提示
    system: str = None,       # 系统提示
    temperature: float = 1.0, # 温度参数
    max_tokens: int = None,   # 最大token数（仅DeepSeek）
    context: List = None,     # 上下文（仅Ollama）
    options: Dict = None,     # 选项参数（仅Ollama）
    stream: bool = False,     # 是否流式输出
    callback: Callable = None # 回调函数（仅Ollama）
)
```

##### chat_completion()

DeepSeek风格的对话API

```python
chat_completion(
    messages: List[Dict[str, str]], # 对话消息列表
    model: str = "deepseek-chat",   # 模型名称
    temperature: float = 1.0,       # 温度参数
    max_tokens: int = None,         # 最大token数
    stream: bool = False,           # 是否流式输出
    response_format: Dict = None    # 响应格式
)
```

##### reasoner_completion()

使用推理模型进行对话

```python
reasoner_completion(
    messages: List[Dict[str, str]], # 对话消息列表
    temperature: float = 1.0,       # 温度参数
    max_tokens: int = None          # 最大token数
)
```

### 兼容性函数

为了保持与原有代码的兼容性，提供了以下函数：

```python
from model.client import generate, pull, list_models, delete, show, heartbeat

# 这些函数与原有的ollama.client接口完全兼容
response, context = generate("qwen3", "你好", system="你是助手")
models = list_models()
status = heartbeat()
```

## 响应格式处理

统一客户端会自动处理不同模型的响应格式：

- **Ollama模型**: 返回 `(response_text, context)`元组
- **DeepSeek模型**: 返回完整的API响应字典

内部的 `_extract_response_content()`函数会自动提取实际的文本内容。

## 错误处理

客户端包含完善的错误处理机制：

```python
try:
    response = client.generate("deepseek-chat", "你好")
except ValueError as e:
    print(f"配置错误: {e}")
except requests.exceptions.RequestException as e:
    print(f"网络请求错误: {e}")
except Exception as e:
    print(f"其他错误: {e}")
```

## 示例脚本

运行 `example_usage.py`来查看完整的使用示例：

```bash
python example_usage.py
```

## 注意事项

1. **API密钥**: DeepSeek模型需要有效的API密钥
2. **Ollama服务**: 使用Ollama模型前需要确保Ollama服务正在运行
3. **模型下载**: 使用Ollama模型前需要先下载相应的模型
4. **网络连接**: DeepSeek模型需要互联网连接

## 故障排除

### 常见问题

1. **DeepSeek API密钥未设置**

   ```
   ValueError: DeepSeek API密钥未设置
   ```

   解决：设置环境变量 `DEEPSEEK_API_KEY`或在代码中提供API密钥
2. **Ollama服务未运行**

   ```
   requests.exceptions.ConnectionError
   ```

   解决：启动Ollama服务 `ollama serve`
3. **模型不存在**

   ```
   404 Not Found
   ```

   解决：对于Ollama模型，先拉取模型 `ollama pull model_name`

### 调试模式

启用详细日志记录：

```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

## 贡献

欢迎提交问题和改进建议！
