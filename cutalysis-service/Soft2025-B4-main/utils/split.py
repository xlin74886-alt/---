"""处理文本分割和处理的模块"""
import logging
from typing import List, Dict

logger = logging.getLogger(__name__)

def strict_comma_split(segment: Dict) -> List[Dict]:
    """增强版严格逗号分割，处理空文本问题"""
    # 获取所有逗号位置（包括中英文逗号）
    comma_indices = get_comma_positions(segment['words'])
    
    # 将words按comma_indices分割成多个片段
    words = segment['words']
    split_indices = [0] + comma_indices + [len(words)]
    segments = []
    
    # 检查每个分割后的片段长度
    for i in range(len(split_indices) - 1):
        seg_words = words[split_indices[i]:split_indices[i+1]]
        if not seg_words:
            continue
        # 生成对应的文本
        seg_text = ''.join([w['word'] for w in seg_words])
        # 如果分割后的文本长度小于8个字符，则跳过这个分割点
        if len(seg_text.strip()) < 8 and i < len(split_indices) - 2:
            continue
            
        # 计算起止时间
        seg_start = seg_words[0]['start']
        seg_end = seg_words[-1]['end']
        
        # 将中文逗号替换为英文逗号
        seg_text = seg_text.replace(',', '，')
        
        # 构建新segment
        new_segment = {
            'text': seg_text.strip().rstrip('。,.;！？!?'),
            'words': seg_words,
            'start': seg_start,
            'end': seg_end
        }
        segments.append(new_segment)
        
    # 如果没有有效的分割，返回原始片段
    if not segments:
        # 将中文逗号替换为英文逗号
        segment['text'] = segment['text'].replace('，', ',')
        return [segment]
        
    return segments

def get_comma_positions(words: List[Dict]) -> List[int]:
    """获取所有逗号在word文本中的位置"""
    positions = []
    for i, word in enumerate(words):
        # 检查单词是否包含逗号
        if ',' in word['word'] or '，' in word['word']:
            positions.append(i+1)
    return positions

def split_by_new_comma(segment: Dict) -> List[Dict]:
    """根据大模型添加的逗号分割文本并使用words字段计算准确的时间轴"""
    text = segment['text']
    words = segment.get('words', [])
    
    if not text or not words:
        return [segment]
        
    # 找到所有逗号的位置（包括中英文逗号）
    comma_positions = []
    current_pos = 0
    for char in text:
        if char in (',', '，'):
            comma_positions.append(current_pos)
        current_pos += 1
        
    if not comma_positions:
        return [segment]
        
    # 按逗号分割文本
    segments = []
    start_pos = 0
    for comma_pos in comma_positions:
        # 获取当前片段文本
        part_text = text[start_pos:comma_pos].strip()
        if not part_text:
            start_pos = comma_pos + 1
            continue
            
        # 找到对应的words范围
        char_count = 0
        word_start = None
        word_end = None
        
        for i, word in enumerate(words):
            word_len = len(word['word'])
            if word_start is None and char_count >= start_pos:
                word_start = i
            if char_count + word_len > comma_pos:
                word_end = i
                break
            char_count += word_len
            
        if word_end is None:
            word_end = len(words)
            
        if word_start is not None and word_end is not None:
            part_words = words[word_start:word_end]
            if part_words:
                segments.append({
                    'text': part_text,
                    'words': part_words,
                    'start': part_words[0]['start'],
                    'end': part_words[-1]['end']
                })
        
        start_pos = comma_pos + 1
        
    # 处理最后一段
    if start_pos < len(text):
        last_text = text[start_pos:].strip()
        if last_text:
            char_count = 0
            word_start = None
            word_end = None
            
            for i, word in enumerate(words):
                word_len = len(word['word'])
                if word_start is None and char_count >= start_pos:
                    word_start = i
                char_count += word_len
                
            if word_start is not None:
                part_words = words[word_start:]
                if part_words:
                    segments.append({
                        'text': last_text,
                        'words': part_words,
                        'start': part_words[0]['start'],
                        'end': part_words[-1]['end']
                    })
    
    return segments if segments else [segment]

def process_text(text: str) -> str:
    """使用大模型分割文本"""
    # 注意：这个方法需要model_processor，暂时返回原文本
    # 如果需要使用大模型，需要在这里添加相应的导入和实现
    return text


# 测试代码
if __name__ == "__main__":
    import json

    # 读取test.json
    with open("output/subtitle.json", "r", encoding="utf-8") as f:
        data = json.load(f)
    segments = data.get("transcript", {}).get("segments", [])

    segment_split = []
    # for data in segments:
    #     # 第一步：先用逗号分割
    #     initial_segments = strict_comma_split(data)
    #     segment_split.extend(initial_segments)
    
    # INSERT_YOUR_CODE
    with open("test.json", "w", encoding="utf-8") as f:
        json.dump(segment_split, f, ensure_ascii=False, indent=2) 