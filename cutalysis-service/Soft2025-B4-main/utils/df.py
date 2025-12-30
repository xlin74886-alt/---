import uuid
import pandas as pd
import numpy as np
from .prompts import *
import json
import re
import logging
import networkx as nx
import seaborn as sns
import random

logger = logging.getLogger(__name__)

def documents2Dataframe(documents) -> pd.DataFrame:
    rows = []
    for chunk in documents:
        row = {
            "text": chunk.page_content,
            **chunk.metadata,
            "chunk_id": uuid.uuid4().hex,
        }
        rows = rows + [row]

    df = pd.DataFrame(rows)
    return df

def contextual_proximity(df: pd.DataFrame) -> pd.DataFrame:
    ## Melt the dataframe into a list of nodes
    dfg_long = pd.melt(
        df, id_vars=["chunk_id"], value_vars=["node_1", "node_2"], value_name="node"
    )
    dfg_long.drop(columns=["variable"], inplace=True)
    # Self join with chunk id as the key will create a link between terms occuring in the same text chunk.
    dfg_wide = pd.merge(dfg_long, dfg_long, on="chunk_id", suffixes=("_1", "_2"))
    # drop self loops
    self_loops_drop = dfg_wide[dfg_wide["node_1"] == dfg_wide["node_2"]].index
    dfg2 = dfg_wide.drop(index=self_loops_drop).reset_index(drop=True)
    ## Group and count edges.
    dfg2 = (
        dfg2.groupby(["node_1", "node_2"])
        .agg({"chunk_id": ",".join})
        .reset_index()
    )
    # Rename columns to standard source and target
    dfg2 = dfg2.rename(columns={"node_1": "source", "node_2": "target"})
    # Add count column
    dfg2["count"] = dfg2["chunk_id"].str.count(",") + 1
    dfg2.replace("", np.nan, inplace=True)
    dfg2.dropna(subset=["source", "target"], inplace=True)
    # Drop edges with 1 count
    dfg2 = dfg2[dfg2["count"] != 1]
    dfg2["edge"] = "contextual proximity"
    dfg2["relation"] = "关联关系"
    # Add time column if it exists in the original dataframe
    if "time" in df.columns:
        dfg2["time"] = df["time"].iloc[0]
    return dfg2

def df2ConceptsList(dataframe: pd.DataFrame) -> list:
    # dataframe.reset_index(inplace=True)
    results = dataframe.apply(
        lambda row: extractConcepts(
            row.text, {"chunk_id": row.chunk_id, "type": "concept"}
        ),
        axis=1,
    )
    # invalid json results in NaN
    results = results.dropna()
    results = results.reset_index(drop=True)

    ## Flatten the list of lists to one single list of entities.
    concept_list = np.concatenate(results).ravel().tolist()
    return concept_list


def concepts2Df(concepts_list) -> pd.DataFrame:
    ## Remove all NaN entities
    concepts_dataframe = pd.DataFrame(concepts_list).replace(" ", np.nan)
    concepts_dataframe = concepts_dataframe.dropna(subset=["entity"])
    concepts_dataframe["entity"] = concepts_dataframe["entity"].apply(
        lambda x: x.lower()
    )

    return concepts_dataframe


def df2Graph(dataframe: pd.DataFrame, model=None) -> list:
    # dataframe.reset_index(inplace=True)
    results = dataframe.apply(
        lambda row: graphPrompt(row.text, {"chunk_id": row.chunk_id}, model), axis=1
    )
    # invalid json results in NaN
    results = results.dropna()
    results = results.reset_index(drop=True)

    # print("results:", results)
    # print("results length:", len(results))

    if len(results) == 0:
        return []
    concept_list = np.concatenate(results).ravel().tolist()
    return concept_list


def graph2Df(nodes_list) -> pd.DataFrame:
    ## Remove all NaN entities
    graph_dataframe = pd.DataFrame(nodes_list).replace(" ", np.nan)
    graph_dataframe = graph_dataframe.dropna(subset=["node_1", "node_2"])
    graph_dataframe["node_1"] = graph_dataframe["node_1"].apply(lambda x: x.lower())
    graph_dataframe["node_2"] = graph_dataframe["node_2"].apply(lambda x: x.lower())
    
    # Clean and normalize text values
    def clean_text(text):
        if not isinstance(text, str):
            return ""
        # Remove control characters and normalize whitespace
        text = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', text)
        text = re.sub(r'\s+', ' ', text).strip()
        return text.lower()
    
    # Clean edge and relation text if they exist
    if "edge" in graph_dataframe.columns:
        graph_dataframe["edge"] = graph_dataframe["edge"].apply(clean_text)
    if "relation" in graph_dataframe.columns:
        graph_dataframe["relation"] = graph_dataframe["relation"].apply(clean_text)
    
    # Ensure time field exists
    if "time" not in graph_dataframe.columns:
        graph_dataframe["time"] = ""
    
    return graph_dataframe

def summaryFromText(file: str, model: str = "qwen3") -> list:
    with open(file, "r", encoding='utf-8') as f:
        subtitle = json.load(f)
    text = "\n".join(f"{segment['text']}" for segment in subtitle["transcript"]["segments"])

    return contextSummary(text, model=model)


def syllabusFromText(file: str, model: str = "qwen3") -> list:
    with open(file, "r", encoding='utf-8') as f:
        subtitle = json.load(f)
    text = "\n".join(f"{format_timestamp(segment['start'])} {format_timestamp(segment['end'])} {segment['text']} " for segment in subtitle["transcript"]["segments"])

    return syllabusGet(text, model=model)

def extractFromText(file: str, model: str = "qwen3") -> dict:
    """
    从文本文件中提取知识图谱
    
    Args:
        file: JSON文件路径
        
    Returns:
        dict: ECharts格式的知识图谱数据
    """
    try:
        with open(file, "r", encoding='utf-8') as f:
            subtitle = json.load(f)
        text_format = subtitle["transcript"]["segments"]

        # 1. 提取概念列表
        concepts_list = contextExtract(text_format, model=model)
        if not concepts_list:
            logger.error("未能提取到概念")
            return {}
            
        # 为每个概念添加唯一的chunk_id
        for concept in concepts_list:
            concept['chunk_id'] = str(uuid.uuid4())
            # 确保每个概念都有必要的字段
            if 'node_1' not in concept or 'node_2' not in concept:
                logger.error(f"Invalid concept format: {concept}")
                continue
        
        # 2. 转换为DataFrame
        dfg1 = graph2Df(concepts_list)
        if dfg1.empty:
            logger.error("转换DataFrame失败")
            return {}
            
        dfg1.replace("", np.nan, inplace=True)
        dfg1.dropna(subset=["node_1", "node_2", 'edge'], inplace=True)
        dfg1['count'] = 4  # 设置初始权重
        
        # 3. 计算上下文接近度
        dfg2 = contextual_proximity(dfg1)
        
        # 4. 合并两个DataFrame
        dfg = pd.concat([dfg1, dfg2], axis=0)
        dfg = (
            dfg.groupby(["node_1", "node_2"])
            .agg({
                "chunk_id": ",".join, 
                "edge": ','.join, 
                'count': 'sum', 
                'time': 'first',
                'relation': 'first'
            })
            .reset_index()
        )
        
        # 5. 创建NetworkX图
        nodes = pd.concat([dfg['node_1'], dfg['node_2']], axis=0).unique()
        G = nx.Graph()
        
        # 添加节点
        for node in nodes:
            G.add_node(str(node))
        
        # 添加边
        for _, row in dfg.iterrows():
            G.add_edge(
                str(row["node_1"]),
                str(row["node_2"]),
                title=row["edge"],
                weight=row['count']/4,
                time=row.get('time', ''),
                relation=row.get('relation', '关联关系')
            )
        
        # 6. 计算社区
        communities_generator = nx.community.girvan_newman(G)
        top_level_communities = next(communities_generator)
        next_level_communities = next(communities_generator)
        communities = sorted(map(sorted, next_level_communities))
        
        # 7. 为社区添加颜色
        palette = "hls"
        p = sns.color_palette(palette, len(communities)).as_hex()
        random.shuffle(p)
        
        # 8. 构建ECharts格式的结果
        echarts_data = {
            "nodes": [],
            "links": [],
            "categories": []
        }
        
        # 添加节点信息
        for node in G.nodes():
            # 计算基础大小，使用对数缩放来减小差异
            base_size = 40  # 最小大小
            degree = G.degree[node]
            # 使用对数函数来平滑大小差异，并限制在40-200范围内
            size = base_size + (160 * (1 - 1 / (1 + degree/2)))
            node_data = {
                "id": node,
                "name": node,
                "symbolSize": size,  # 使用计算后的大小
                "category": None,
            }
            echarts_data["nodes"].append(node_data)
        
        # 添加边信息
        for edge in G.edges(data=True):
            link_data = {
                "source": edge[0],
                "target": edge[1],
                "value": edge[2].get('weight', 1),
                "title": edge[2].get('title', ''),
                "time": edge[2].get('time', ''),
                "relation": edge[2].get('relation', '关联关系')
            }
            echarts_data["links"].append(link_data)
        
        # 添加社区信息作为类别
        for i, community in enumerate(communities):
            # 找出社区中连接数最多的节点
            community_nodes = [node for node in community]
            max_degree_node = max(community_nodes, key=lambda x: G.degree[x])
            
            category_data = {
                "name": max_degree_node,  # 使用度数最大的节点作为社区名称
            }
            echarts_data["categories"].append(category_data)
            
            # 更新节点的类别
            for node in community:
                for node_data in echarts_data["nodes"]:
                    if node_data["id"] == node:
                        node_data["category"] = i
        
        return echarts_data
        
    except Exception as e:
        logger.error(f"生成知识图谱失败: {e}")
        return {}

def translateText(text: str, language: str, model: str = "qwen3") -> dict:
    """
    将文本翻译成目标语言，支持大文本的分块处理
    
    Args:
        text: 要翻译的文本（JSON字符串）
        language: 目标语言代码
        
    Returns:
        dict: 翻译后的文本字典
    """
        
    try:
        if model == "deepseek-chat" or model == "deepseek-reasoner":
            return json.dumps(contextTranslate(text, language, model=model))

        # 解析输入的JSON字符串
        texts = json.loads(text)

        # 将字典拆分为每20个为一组
        def chunk_dict(d, chunk_size):
            items = list(d.items())
            for i in range(0, len(items), chunk_size):
                yield dict(items[i:i+chunk_size])

        chunk_size = 20
        translated_chunks = []
        
        # 处理每个分块
        for chunk in chunk_dict(texts, chunk_size):
            chunk_text = json.dumps(chunk, ensure_ascii=False)
            translated_text = contextTranslate(chunk_text, language, model=model)
            try:
                translated_chunk = json.loads(translated_text)
            except Exception as e:
                logger.error(f"翻译结果解析失败: {e}, 原始返回: {translated_text}")
                translated_chunk = {}
            translated_chunks.append(translated_chunk)

        # 合并所有翻译结果
        merged_result = {}
        for chunk in translated_chunks:
            merged_result.update(chunk)
        return merged_result
        
    except Exception as e:
        logger.error(f"翻译处理失败: {e}")
        return {}

def correctText(list: list, model: str = "qwen3") -> list:
    # 将文本按行分割成段落
    text_format = "\n".join(f"{segment['start']} {segment['end']} {segment['text']}" for segment in list)

    if model == "deepseek-chat" or model == "deepseek-reasoner":
        try:
            corrected_text = contextCorrect(text_format, model=model)
            
            # 将修正后的文本转换回字典列表格式
            result = []
            segments = corrected_text.strip().split('\n')
            
            for segment in segments:
                try:
                    # 分割时间戳和文本
                    parts = segment.split(' ', 2)  # 最多分割两次，保留文本中的空格
                    if len(parts) == 3:
                        start, end, text = parts
                        result.append({
                            'start': start,
                            'end': end,
                            'text': text
                        })
                except Exception as e:
                    print(f"Error processing segment: {segment}")
                    print(f"Error details: {str(e)}")
                    continue
                    
            return result
        except Exception as e:
            print(f"Error with deepseek correction: {e}")
            return list  # 返回原始列表

    segments = text_format.strip().split('\n')
    # 将段落按20个为一组分块处理
    def chunk_list(lst, chunk_size):
        for i in range(0, len(lst), chunk_size):
            yield lst[i:i+chunk_size]
    
    # 处理每个分块并合并结果
    merged_segments = []
    for chunk in chunk_list(segments, 20):
        # 将分块中的段落重新组合成文本
        chunk_text = "\n".join(chunk)
        # 调用模型进行修正
        corrected_chunk = contextCorrect(chunk_text, model=model)
        # 将修正后的文本分割回段落
        corrected_segments = corrected_chunk.strip().split('\n')
        merged_segments.extend(corrected_segments)
    
    # 将修正后的文本转换回字典列表格式
    result = []
    for segment in merged_segments:
        try:
            # 分割时间戳和文本
            parts = segment.split(' ', 2)  # 最多分割两次，保留文本中的空格
            if len(parts) == 3:
                start, end, text = parts
                result.append({
                    'start': start,  
                    'end': end,
                    'text': text
                })
        except Exception as e:
            print(f"Error processing segment: {segment}")
            print(f"Error details: {str(e)}")
            continue
    
    return result

def format_timestamp(timestamp):
    """Convert timestamp to mm:ss format"""
    if isinstance(timestamp, str):
        # If already in mm:ss format, return as is
        if ':' in timestamp:
            return timestamp
        # If it's a string number, convert to float
        try:
            timestamp = float(timestamp)
        except ValueError:
            return timestamp  # Return original string if not a number
    
    minutes = int(timestamp // 60)
    seconds = int(timestamp % 60)
    return f"{minutes:02d}:{seconds:02d}"
