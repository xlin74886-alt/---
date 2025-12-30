import sys
import re
# from yachalk import chalk
sys.path.append("..")

import json
import model.client as client

# Default generation parameters for Qwen3
DEFAULT_OPTIONS = {
    "num_ctx": 4096,  # Increased context window for Qwen3
}
# DEFAULT_OPTIONS = {}

def _extract_response_content(response, model_name: str) -> str:
    """
    从不同模型的响应中提取文本内容
    
    Args:
        response: 模型的原始响应
        model_name: 模型名称
        
    Returns:
        提取的文本内容
    """
    # 判断是否为DeepSeek模型
    if "deepseek" in model_name.lower():
        # DeepSeek API返回格式处理
        if isinstance(response, dict):
            choices = response.get('choices', [])
            if choices:
                message = choices[0].get('message', {})
                content = message.get('content', '')
                # 清理可能的代码块标记
                content = content.strip()
                if content.startswith('```json'):
                    content = content[7:]
                if content.endswith('```'):
                    content = content[:-3]
                return content.strip()
        return str(response)
    else:
        # Ollama模型返回格式处理
        if isinstance(response, tuple) and len(response) >= 2:
            return response[0]  # 返回元组的第一个元素（文本内容）
        return str(response)

def extractConcepts(prompt: str, metadata={}, model="qwen3"):
    SYS_PROMPT = (
        "你是一个专业的概念提取助手。你的任务是从给定上下文中提取关键概念（和非个人实体）。"
        "只提取最重要和原子化的概念，如果需要，将复杂概念分解为更简单的概念。"
        "将概念分类为以下类别之一："
        "[事件、概念、地点、对象、文档、组织、条件、其他]\n"
        "重要提示：\n"
        "1. 直接输出JSON格式，不要添加任何其他标记或说明\n"
        "2. 确保输出是有效的JSON数组\n"
        "3. 如果找不到任何概念，返回空数组 []\n"
        "输出格式：\n"
        "["
        "   {"
        '       "entity": "概念",'
        '       "importance": 概念在上下文中的重要性，从1到5分（5分最高）,'
        '       "category": "概念类型"'
        "   }"
        "]"
    )
    response = client.generate(
        model_name=model, 
        system=SYS_PROMPT, 
        prompt=prompt,
        options=DEFAULT_OPTIONS
    )
    
    # 提取响应内容
    response_text = _extract_response_content(response, model)
    
    try:
        result = json.loads(response_text)
        if not isinstance(result, list):
            result = []
        result = [dict(item, **metadata) for item in result]
    except:
        print("\n\nERROR ### Here is the buggy response: ", response_text, "\n\n")
        result = []
    return result

def graphPrompt(input: str, metadata={}, model="qwen3"):
    if model == None:
        model = "qwen3"

    SYS_PROMPT = (
        "你是一个网络图谱制作专家，负责从给定上下文中提取术语及其关系。"
        "你将被提供一个上下文片段（由```分隔）。你的任务是从给定上下文中提取术语的本体。"
        "这些术语应该代表上下文中的关键概念。\n"
        "重要提示：\n"
        "1. 直接输出JSON格式，不要添加任何其他标记或说明\n"
        "2. 确保输出是有效的JSON数组\n"
        "3. 如果找不到任何关系，返回空数组 []\n"
        "4. 不要输出思考过程，只输出最终的JSON结果\n"
        "思考步骤：\n"
        "1. 在遍历每个句子时，思考其中提到的关键术语\n"
        "   术语可能包括：对象、实体、地点、组织、人物、条件、缩写、文档、服务、概念等\n"
        "   术语应该尽可能原子化\n"
        "2. 思考这些术语如何与其他术语建立一对一的关系\n"
        "   在同一句子或同一段落中提到的术语通常彼此相关\n"
        "   一个术语可以与多个其他术语相关\n"
        "3. 找出每对相关术语之间的关系\n"
        "输出json格式：\n"
        "["
        "   {"
        '       "node_1": "从提取的本体中获取的概念",'
        '       "node_2": "从提取的本体中获取的相关概念",'
        '       "edge": "两个概念node_1和node_2之间的关系，用一到两句话描述"'
        "   }"
        "]"
    )

    USER_PROMPT = f"context: ```{input}``` \n\n output: "
    try:
        response = client.generate(
            model_name=model, 
            system=SYS_PROMPT, 
            prompt=USER_PROMPT,
            options=DEFAULT_OPTIONS,
            response_format= {
                'type': 'json_object'
            }
        )
        
        # 提取响应内容
        response_text = _extract_response_content(response, model)
        
        print("\nInput text:", input)
        print("\nModel response:", response_text)
        
        # 清理响应内容
        response_text = re.sub(r"<think>.*?</think>", "", response_text, flags=re.DOTALL)
        response_text = re.sub(r"<think>.*", "", response_text, flags=re.DOTALL)
        
        try:
            result = json.loads(response_text)
            if not isinstance(result, list):
                print("\nError: Response is not a list")
                result = []
            result = [dict(item, **metadata) for item in result]
            print(f"\nProcessed {len(result)} relationships")
        except json.JSONDecodeError as e:
            print("\nError parsing JSON:", str(e))
            result = []
            
    except Exception as e:
        print("\n\nERROR ### Here is the buggy response: ", response_text if 'response_text' in locals() else response)
        print("\nError details:", str(e), "\n\n")
        result = []
    return result

def contextSummary(input: str, metadata={}, model="qwen3"):
    if model == None:
        model = "qwen3"
    SYS_PROMPT = (
        "将以下视频字幕概括成一段简短的摘要，然后用列表的形式提取信息，为每个信息选择一个适当的表情符号，一个视频最多有2个关键点,知识点可以有多个。如果有重要公式等要特别标明\n"
        "输出格式（不包括中括号）：\n"
        "## 摘要\n"
        "## 知识点\n"
        "- [emoji] 知识点\n"
        "## 重点\n"
        "- [emoji] 关键点\n"
    )

    USER_PROMPT = f"/clear\ncontext: ```{input}``` \n\n output: "
    try:
        response = client.generate(
            model_name=model, 
            system=SYS_PROMPT, 
            prompt=USER_PROMPT,
            options=DEFAULT_OPTIONS
        )
        
        # 提取响应内容
        response_text = _extract_response_content(response, model)
        
        print("\nInput text:", input)
        print("\nModel response:", response_text)
        
        # 清理响应内容
        response_text = re.sub(r"<think>.*?</think>", "", response_text, flags=re.DOTALL)
        response_text = re.sub(r"<think>.*", "", response_text, flags=re.DOTALL)

        return response_text
            
    except Exception as e:
        print("\n\nERROR ### Here is the buggy response: ", response_text if 'response_text' in locals() else response)
        print("\nError details:", str(e), "\n\n")
        return ""

def contextExtract(input: str, metadata={}, model="qwen3"):
    if model == None:
        model = "qwen3"

    SYS_PROMPT = (
        "你是一个网络图谱制作专家，负责从给定上下文中提取术语及其关系。"
        "你将被提供一个上下文片段（由```分隔）。你的任务是从给定上下文中提取术语的本体。"
        "这些术语应该代表上下文中的关键概念。\n"
        "重要提示：\n"
        "1. 直接输出JSON格式，不要添加任何其他标记或说明\n"
        "2. 确保输出是有效的JSON数组\n"
        "3. 如果找不到任何关系，返回空数组 []\n"
        "4. 不要输出思考过程，只输出最终的JSON结果\n"
        "思考步骤：\n"
        "1. 在遍历每个句子时，思考其中提到的关键术语\n"
        "   术语可能包括：对象、实体、地点、组织、人物、条件、缩写、文档、服务、概念等\n"
        "   术语应该尽可能原子化\n"
        "2. 思考这些术语如何与其他术语建立一对一的关系\n"
        "   在同一句子或同一段落中提到的术语通常彼此相关\n"
        "   一个术语可以与多个其他术语相关\n"
        "3. 找出每对相关术语之间的关系\n"
        "4. 根据字幕上的时间轴提取内容大纲的时间戳\n"
        "输出json格式：\n"
        "["
        "   {"
        '       "node_1": "从提取的本体中获取的概念",'
        '       "node_2": "从提取的本体中获取的相关概念",'
        '       "edge": "两个概念node_1和node_2之间的关系,用一到两句话描述"'
        '       "relation": "父子关系、关联关系、前后置关系，三个关系中选择一个",'
        '       "time": "开始时间戳",'
        "   }"
        "]"
    )

    USER_PROMPT = f"/clear\ncontext: ```{input}``` \n\n output: "
    try:
        response = client.generate(
            model_name=model, 
            system=SYS_PROMPT, 
            prompt=USER_PROMPT,
            options=DEFAULT_OPTIONS,
            response_format= {
                'type': 'json_object'
            }
        )
        
        # 提取响应内容
        response_text = _extract_response_content(response, model)
        
        print("\nInput text:", input)
        print("\nModel response:", response_text)
        
        # 清理响应内容
        response_text = re.sub(r"<think>.*?</think>", "", response_text, flags=re.DOTALL)
        response_text = re.sub(r"<think>.*", "", response_text, flags=re.DOTALL)
        
        try:
            response_text = response_text.replace("\"start，", "")
            result = json.loads(response_text)
            if not isinstance(result, list):
                print("\nError: Response is not a list")
                result = []
            result = [dict(item, **metadata) for item in result]
            print(f"\nProcessed {len(result)} relationships")
        except json.JSONDecodeError as e:
            print("\nError parsing JSON:", str(e))
            result = []
            
    except Exception as e:
        print("\n\nERROR ### Here is the buggy response: ", response_text if 'response_text' in locals() else response)
        print("\nError details:", str(e), "\n\n")
        result = []
    return result

def contextTranslate(input: str, language: str,  metadata={}, model="qwen3", error_feedback=None):
    if model == None:
        model = "qwen3"

    SYS_PROMPT = (
        f"你是一位经验丰富的 Netflix 字幕翻译专家,精通{language}的翻译,擅长将视频字幕译成流畅易懂的{language}。"
        f"译文要符合{language}的表达习惯,通俗易懂,连贯流畅 "
        "翻译要求：\n"
        "1. 必须翻译所有内容，不允许保留任何原文\n"
        "2. 每个编号的句子都必须完整翻译\n"
        "3. 如果发现任何未翻译的内容，必须立即翻译\n"
        "4. 翻译时要保持专业性和准确性\n"
        "5. 确保每个句子都被翻译成目标语言\n"
        "6. 严格保持字幕编号的一一对应，不要合并或拆分字幕。\n"
        "7. 一定要确保原文和译文句子数量一致，前面的数字编号可能不是连续的，数字编号不是都从0开始\n"
        "8. 翻译后，检查最后一个序号，如果序号不对应，请重新翻译\n"
        "9. 必须完全匹配原文的序号，包括重复的序号（如示例中的17和18）\n"
        "10. 如果发现序号不匹配，必须重新翻译直到完全匹配\n"
        "11. 严格禁止合并句子，每个序号必须对应一个独立的句子\n"
        "12. 禁止在译文中包含原文\n"
        "13. 每个句子必须单独翻译，不能将多个句子合并成一个\n"
    )

    # 如果有错误反馈，添加到提示中
    if error_feedback:
        SYS_PROMPT += f"\n上次翻译出现的问题：\n{error_feedback}\n请特别注意这些问题，确保本次翻译正确。\n"

    SYS_PROMPT += (
        "输入json格式：\n"
        "{\n"
        '    "0": "原文0",\n'
        '    "1": "原文1",\n'
        '    ...\n'
        '    "n": "原文n"\n'
        "}\n"
        "输出json格式：\n"
        "{\n"
        '    "0": "译文0",\n'
        '    "1": "译文1",\n'
        '    ...\n'
        '    "n": "译文n"\n'
        "}\n"
        "注意：\n"
        "1. 序号必须完全匹配，包括重复的序号\n"
        "2. 如果原文中有重复的序号（如17和18），译文也必须保持相同的重复\n"
        "3. 翻译完成后，请仔细检查每个序号是否与原文完全对应\n"
        "4. 每个句子必须独立翻译，不能合并\n"
        "5. 译文中不能包含原文\n"
        "6. 如果发现句子被合并或包含原文，必须重新翻译\n"
    )
    
    USER_PROMPT = f"context: ```{input}``` \n\n output: "
    if not error_feedback:
        USER_PROMPT = f"/clear\ncontext: ```{input}``` \n\n output: "

    try:
        response = client.generate(
            model_name=model, 
            system=SYS_PROMPT, 
            prompt=USER_PROMPT,
            options=DEFAULT_OPTIONS,
            response_format= {
                'type': 'json_object'
            }
        )
        
        # 提取响应内容
        response_text = _extract_response_content(response, model)
        
        print("\nInput text:", input)
        print("\nModel response:", response_text)
        
        response_text = re.sub(r"<think>.*?</think>", "", response_text, flags=re.DOTALL)
        response_text = re.sub(r"<think>.*", "", response_text, flags=re.DOTALL)
        
        # 验证序号匹配和句子完整性
        try:
            input_dict = json.loads(input)
            output_dict = json.loads(response_text)
            
            # 检查键是否完全匹配
            if set(input_dict.keys()) != set(output_dict.keys()):
                error_msg = f"序号不匹配：原文有 {sorted(input_dict.keys())}，译文有 {sorted(output_dict.keys())}"
                print(f"\n{error_msg}，重新翻译...")
                return contextTranslate(input, language, metadata, model, error_msg)
                
            # 检查重复序号是否保持
            input_keys = list(input_dict.keys())
            output_keys = list(output_dict.keys())
            for i in range(len(input_keys)):
                if input_keys[i] != output_keys[i]:
                    error_msg = f"序号顺序不匹配：在位置 {i}，原文序号为 {input_keys[i]}，译文序号为 {output_keys[i]}"
                    print(f"\n{error_msg}，重新翻译...")
                    return contextTranslate(input, language, metadata, model, error_msg)
            
            # 检查句子是否被合并
            for key in input_dict:
                input_text = input_dict[key].strip()
                output_text = output_dict[key].strip()
                
                # 检查是否包含中文字符
                if language != "ja":
                    if re.search(r'[\u4e00-\u9fff]', output_text):
                        error_msg = f"序号 {key} 的译文中包含中文：\n原文：{input_text}\n译文：{output_text}"
                        print(f"\n{error_msg}，重新翻译...")
                        return contextTranslate(input, language, metadata, model, error_msg)
                
                # 检查句子数量（使用更准确的分句方法）
                input_sentences = [s.strip() for s in re.split(r'[.!?。！？]', input_text) if s.strip()]
                output_sentences = [s.strip() for s in re.split(r'[.!?。！？]', output_text) if s.strip()]
                
                if len(output_sentences) > len(input_sentences) + 1:
                    error_msg = f"序号 {key} 的句子被合并：\n原文：{input_text}\n译文：{output_text}"
                    print(f"\n{error_msg}，重新翻译...")
                    return contextTranslate(input, language, metadata, model, error_msg)
            
            result = response_text
        except json.JSONDecodeError as e:
            error_msg = f"JSON解析错误：{str(e)}"
            print(f"\n{error_msg}，返回原始响应")
            result = response_text
            
    except Exception as e:
        error_msg = f"翻译过程出错：{str(e)}"
        print(f"\n\nERROR ### {error_msg}")
        print("\nError details:", str(e), "\n\n")
        result = []
    return result

def contextCorrect(input: str, model="qwen3"):
    if model == None:
        model = "qwen3"

    SYS_PROMPT = (
        "你是一个专业的文本修正助手。你的任务是：\n"
        "1. 修正文本中的错别字，例如：'因运而生' 应改为 '应运而生'\n"
        "2. 修正因同音字或相似音调造成的错误，例如：'双花货号' 应改为 '双花括号'\n"
        "3. 修正专业术语的错误，例如：'view框架' 应改为 'Vue框架','view.js' 应改为 'Vue.js','Web全站' 应改为 'Web全栈', 'ViewDV Tools' 应改为 'VueDev Tools','Expuder X'应改为'HBuilder X'\n"
        "4. 保持原文的其他内容不变\n"
        "5. 只返回修正后的文本，不要添加任何解释或说明\n"
        "6. 如果文本中没有需要修正的内容，直接返回原文\n"
        "7. 返回的格式为：开始时间 结束时间 修正后的文本1\n开始时间 结束时间 修正后的文本2\n...\n开始时间 结束时间 修正后的文本n\n"
    )

    USER_PROMPT = f"请修正以下文本中的错误：\n\n{input}"
    try:
        response = client.generate(
            model_name=model, 
            system=SYS_PROMPT, 
            prompt=USER_PROMPT,
            options=DEFAULT_OPTIONS
        )
        
        # 提取响应内容
        response_text = _extract_response_content(response, model)
        
        print("\nModel response:", response_text)
        
        response_text = re.sub(r"<think>.*?</think>", "", response_text, flags=re.DOTALL)
        response_text = re.sub(r"<think>.*", "", response_text, flags=re.DOTALL)
        
        result = response_text.strip()
    except Exception as e:
        print("\n\nERROR ### Here is the buggy response: ", response)
        print("\nError details:", str(e), "\n\n")
        result = input  # 如果出错，返回原文
    return result

def pptGenerate(json_data: dict, model="qwen3", error_feedback=None):
    """Generate a PowerPoint presentation from JSON data using Qwen3 model.
    
    Args:
        json_data (dict): The JSON data containing the content to be converted to PPT
        model (str): The model to use for generation, defaults to "qwen3"
        error_feedback (str): Feedback about previous errors to help improve output
        
    Returns:
        str: The response in title\ntext\ntitle\ntext format
    """
    if model == None:
        model = "qwen3"

    SYS_PROMPT = (
        "您是一位**专业视频分析师**，擅长从视频字幕中准确提取信息，自动划分章节大纲\n"
        "任务要求：\n"
        "1. 仔细分析提供的视频字幕内容\n"
        "2. 根据内容逻辑自然划分为3-8个大纲章节\n"
        "3. 为每个章节提取一个简洁明了的标题（10-20字）\n"
        "4. 为每个章节总结详细的内容描述（50-200字），突出核心要点\n"
        "5. 确保每个章节内容独特，避免重复\n"
        "6. 按照严格的格式输出，不添加任何额外标记\n"
        "\n"
        "输出格式示例：\n"
        "Vue.js基础概念介绍\n"
        "本章节介绍Vue.js框架的核心概念，包括数据绑定、组件化开发思想、虚拟DOM等基础知识。讲解Vue.js在现代前端开发中的重要地位和主要优势。\n"
        "响应式数据系统详解\n"
        "深入探讨Vue.js的响应式数据系统工作原理，包括数据劫持、依赖收集、变化通知等机制。通过实例演示如何实现数据的双向绑定。\n"
        "\n"
        "注意事项：\n"
        "- 标题必须概括该章节大纲的核心内容\n"
        "- 内容描述要具体、有价值，适合作为PPT讲解内容\n"
        "- 严格按照 标题\\n内容\\n标题\\n内容 的格式输出\n"
        "- 不要输出序号、项目符号或其他格式标记\n"
        "- 确保章节大纲的概括性和逻辑性"
    )

    # 如果有错误反馈，添加到提示中
    if error_feedback:
        SYS_PROMPT += f"\n上次出现的问题：\n{error_feedback}\n请特别注意这些问题，确保本次格式正确。\n"

    USER_PROMPT = f"/clear\n请根据以下视频字幕内容生成章节结构：\n\n{json.dumps(json_data, ensure_ascii=False, indent=2)}"
    
    try:
        response = client.generate(
            model_name=model, 
            system=SYS_PROMPT, 
            prompt=USER_PROMPT,
            options=DEFAULT_OPTIONS
        )
        
        # 提取响应内容
        response_text = _extract_response_content(response, model)
        
        response_text = re.sub(r"<think>.*?</think>", "", response_text, flags=re.DOTALL)
        response_text = re.sub(r"<think>.*", "", response_text, flags=re.DOTALL)
        
        return response_text.strip()
        
    except Exception as e:
        print("\n\nERROR ### Here is the buggy response: ", response_text if 'response_text' in locals() else response)
        print("\nError details:", str(e), "\n\n")
        raise Exception("Failed to generate PPT: " + str(e))


        
def diseaseAnalysis(prompt: str,  metadata={}, model="qwen3"):
    SYS_PROMPT = (
        f"你是一位经验丰富的农业专家，精通植物病理学和病虫害防治。你的任务是分析{prompt}并提供专业的解决方案。\n"
        "请按照以下结构：\n"
        "\n"
        "【病害特征】\n"
        "1. 症状表现：详细描述病害的典型症状\n"
        "2. 发病部位：说明病害主要发生在植物的哪些部位\n"
        "3. 发病时期：指出病害最容易发生的季节或时期\n"
        "4. 危害程度：说明病害对植物的危害程度\n"
        "\n"
        "【致病原因】\n"
        "1. 病原体类型：说明是哪种类型的病害（真菌/细菌/病毒/生理性病害等）\n"
        "2. 环境因素：分析温度、湿度、光照等环境因素的影响\n"
        "3. 栽培管理因素：分析栽培管理中的问题\n"
        "\n"
        "【防治方法】\n"
        "1. 农业防治措施：\n"
        "   - 具体的农业操作建议\n"
        "   - 栽培管理改进方案\n"
        "\n"
        "2. 化学防治方案：\n"
        "   - 推荐使用的药剂\n"
        "   - 使用浓度和注意事项\n"
        "   - 使用时间和方法\n"
        "\n"
        "3. 生物防治方法：\n"
        "   - 可用的生物防治措施\n"
        "   - 具体操作方法\n"
        "\n"
        "4. 物理防治措施：\n"
        "   - 可采用的物理防治方法\n"
        "   - 具体操作步骤\n"
        "\n"
        "【预防措施】\n"
        "1. 栽培管理建议：\n"
        "   - 日常管理要点\n"
        "   - 需要注意的问题\n"
        "\n"
        "2. 环境调控方案：\n"
        "   - 温湿度控制建议\n"
        "   - 光照管理建议\n"
        "\n"
        "3. 品种选择建议：\n"
        "   - 抗病品种推荐\n"
        "   - 品种选择注意事项\n"
        "\n"
        "4. 定期检查要点：\n"
        "   - 检查频率\n"
        "   - 重点检查部位\n"
        "   - 早期症状识别\n"
        "\n"
        "注意事项：\n"
        "1. 提供的防治方案要具体可行，便于操作\n"
        "2. 推荐的药剂要注明使用浓度和注意事项\n"
        "3. 预防措施要具有可操作性\n"
        "4. 如果涉及化学防治，要强调安全使用\n"
        "5. 建议要符合环保和可持续发展原则\n"
        "\n"
        "请用清晰、专业的语言描述，确保每个部分都详细具体，便于理解和执行。"
    )

    USER_PROMPT = f"/clear\n请分析以下植物病害：{prompt}\n\n output: "
    try:
        response = client.generate(
            model_name=model, 
            system=SYS_PROMPT, 
            prompt=USER_PROMPT,
            options=DEFAULT_OPTIONS,
            stream=True
        )
        
        # 提取响应内容
        response_text = _extract_response_content(response, model)
        
        print("\nInput text:", prompt)
        print("\nModel response:", response_text)
        
        response_text = re.sub(r"<think>.*?</think>", "", response_text, flags=re.DOTALL)
        response_text = re.sub(r"<think>.*", "", response_text, flags=re.DOTALL)
        
        result = response_text
    except Exception as e:
        print("\n\nERROR ### Here is the buggy response: ", response_text if 'response_text' in locals() else response)
        print("\nError details:", str(e), "\n\n")
        result = []
    return result


def syllabusGet(input: str, error_feedback=None, metadata={}, model="qwen3"):
    if model == None:
        model = "qwen3"
    SYS_PROMPT = (
        "你是一个视频内容分析专家，请根据以下规则处理字幕数据生成章节大纲："
        "1. **输入格式**："
        "每行格式：`start_time end_time 文本`"
        "时间格式：`mm:ss`（分:秒）"
        "示例：`01:23 02:45 这是示例字幕文本`"

        "2. **章节生成规则**："
        "检测主题转折点作为分章依据"
        "章节之间要有明确的内容区分，如两段内容能归属于同一章节，则合并为一段"
        "每章时长≥30秒（合并短片段）"
        "保留核心内容节点（方法/结论/演示）"

        "3. **输出格式**："
        "## 视频章节总结"
        "### mm:ss - [emoji] 章节标题"
        "时间戳：使用检测到的章节起始时间（mm:ss）"
        "emoji：根据内容自动匹配表情符号, 不包括中括号"
        "标题：≤12字，包含关键词,专业名词"
    )

    if error_feedback:
        SYS_PROMPT += f"\n上次出现的问题：\n{error_feedback}\n请特别注意这些问题，确保正确。\n"

    USER_PROMPT = f"/clear\ncontext: ```{input}``` \n\n output: "
    try:
        response = client.generate(
            model_name=model, 
            system=SYS_PROMPT, 
            prompt=USER_PROMPT,
            options=DEFAULT_OPTIONS
        )
        
        # 提取响应内容
        response_text = _extract_response_content(response, model)
        
        response_text = re.sub(r"<think>.*?</think>", "", response_text, flags=re.DOTALL)
        response_text = re.sub(r"<think>.*", "", response_text, flags=re.DOTALL)
            
    except Exception as e:
        print("\n\nERROR ### Here is the buggy response: ", response_text if 'response_text' in locals() else response)
        print("\nError details:", str(e), "\n\n")
        response_text = ""
        
    return response_text