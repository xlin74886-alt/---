from flask import Blueprint, Response, request

from utils.auth import authorization
from utils.bucket import rag_Bucket
from utils.db import insert, select, selist, update, delete
from utils.result import ResponseWrapper

knowledge_base_bp = Blueprint('knowledge_base', __name__, url_prefix='/knowledge_base')

# AI搜索
@knowledge_base_bp.route('/aisearch', methods=["POST"])
@authorization
def ai_search(uid):
    try:
        # 获取请求参数
        data = request.get_json()
        if not data or 'query' not in data:
            return ResponseWrapper.error(message="请求参数错误")

        # 获取知识库ID
        uuid = data.get('uuid')
        if not uuid:
            return ResponseWrapper.error(message="知识库ID不能为空")

        # 准备请求参数
        search_params = {
            "query": data['query'],
            "stream": True,
            "rewrite_query": data.get('rewrite_query', True),
            "filters": {
                "type": "eq",
                "key": "folder",
                "value": uuid + '/'
            },
            "model": "@cf/meta/llama-4-scout-17b-16e-instruct"
        }

        import requests
        import json
        def generate():
            response = requests.post(
                f"https://api.cloudflare.com/client/v4/accounts/{rag_Bucket.account_id}/autorag/rags/{rag_Bucket.id}/ai-search",
                headers={
                    "Authorization": f"Bearer {rag_Bucket.token}",
                    "Content-Type": "application/json"
                },
                json=search_params,
                stream=True
            )

            if not response.ok:
                yield f"data: {json.dumps({'error': f'Cloudflare API请求失败: {response.text}'})}\n\n"
                return

            for line in response.iter_lines():
                if line:
                    yield f"data: {line.decode('utf-8')}\n\n"

        resp = Response(generate(), mimetype='text/event-stream')
        # 解决跨域问题，添加CORS响应头
        resp.headers['Access-Control-Allow-Origin'] = '*'
        resp.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        resp.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
        return resp

    except Exception as e:
        return ResponseWrapper.error(message=f"AI搜索失败: {str(e)}")


# 获取我的知识库列表
@knowledge_base_bp.route('/my', methods=["GET"])
@authorization
def get_my_knowledge_bases(uid):
    # 获取分页参数
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    
    if page < 1:
        page = 1
    if page_size < 1 or page_size > 100:
        page_size = 10
    
    offset = (page - 1) * page_size
    
    # 获取知识库列表
    knowledge_bases = selist("""SELECT id, url, uuid
                               FROM knowledge_base 
                               WHERE user_id = %s 
                               ORDER BY id DESC 
                               LIMIT %s OFFSET %s""", (uid, page_size, offset))
    
    # 获取总数
    total = select("SELECT COUNT(*) as count FROM knowledge_base WHERE user_id = %s", (uid,))
    total_count = total['count'] if total else 0
    
    if knowledge_bases is None:
        knowledge_bases = []
    
    return ResponseWrapper.success(data={
        "knowledge_bases": knowledge_bases,
        "total": total_count,
        "page": page,
        "page_size": page_size
    }, message="获取知识库列表成功！")

# 获取知识库详情
@knowledge_base_bp.route('/<int:kb_id>', methods=["GET"])
@authorization
def get_knowledge_base_detail(uid, kb_id):
    # 获取知识库信息
    kb = select("""SELECT kb.id, kb.user_id, kb.url, kb.uuid,
                         u.username as creator_name
                  FROM knowledge_base kb 
                  JOIN user u ON kb.user_id = u.id 
                  WHERE kb.id = %s""", (kb_id,))
    
    if not kb:
        return ResponseWrapper.error(message="知识库不存在。")
    
    # 检查权限：只有创建者可以查看
    if kb['user_id'] != int(uid):
        return ResponseWrapper.error(message="您没有权限查看该知识库。")
    
    return ResponseWrapper.success(data=kb, message="获取知识库详情成功！")

# 通过UUID获取知识库详情
@knowledge_base_bp.route('/uuid/<string:kb_uuid>', methods=["GET"])
@authorization
def get_knowledge_base_by_uuid(uid, kb_uuid):
    # 获取知识库信息
    kb = select("""SELECT kb.id, kb.user_id, kb.url, kb.uuid,
                         u.username as creator_name
                  FROM knowledge_base kb 
                  JOIN user u ON kb.user_id = u.id 
                  WHERE kb.uuid = %s""", (kb_uuid,))
    
    if not kb:
        return ResponseWrapper.error(message="知识库不存在。")
    
    # 检查权限：只有创建者可以查看
    if kb['user_id'] != int(uid):
        return ResponseWrapper.error(message="您没有权限查看该知识库。")
    
    return ResponseWrapper.success(data=kb, message="获取知识库详情成功！")

# 更新知识库
@knowledge_base_bp.route('/<int:kb_id>', methods=["PUT"])
@authorization
def update_knowledge_base(uid, kb_id):
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    
    url = request.json.get('url')
    
    if not url:
        return ResponseWrapper.error(message="资源链接不能为空。")
    
    # 检查知识库是否存在且用户有权限
    kb = select("SELECT user_id FROM knowledge_base WHERE id = %s", (kb_id,))
    if not kb:
        return ResponseWrapper.error(message="知识库不存在。")
    
    if kb['user_id'] != int(uid):
        return ResponseWrapper.error(message="您没有权限修改该知识库。")
    
    # 更新知识库
    result = update("UPDATE knowledge_base SET url = %s WHERE id = %s", 
                   (url, kb_id))
    
    if result > 0:
        return ResponseWrapper.success(message="知识库更新成功！")
    else:
        return ResponseWrapper.error(message="知识库更新失败。")

# 删除知识库
@knowledge_base_bp.route('/<int:kb_id>', methods=["DELETE"])
@authorization
def delete_knowledge_base(uid, kb_id):
    # 检查知识库是否存在且用户有权限
    kb = select("SELECT user_id FROM knowledge_base WHERE id = %s", (kb_id,))
    if not kb:
        return ResponseWrapper.error(message="知识库不存在。")
    
    if kb['user_id'] != int(uid):
        return ResponseWrapper.error(message="您没有权限删除该知识库。")
    
    # 删除知识库
    result = delete("DELETE FROM knowledge_base WHERE id = %s", (kb_id,))
    
    if result > 0:
        return ResponseWrapper.success(message="知识库删除成功！")
    else:
        return ResponseWrapper.error(message="知识库删除失败。")

# 通过UUID删除知识库
@knowledge_base_bp.route('/uuid/<string:kb_uuid>', methods=["DELETE"])
@authorization
def delete_knowledge_base_by_uuid(uid, kb_uuid):
    # 检查知识库是否存在且用户有权限
    kb = select("SELECT user_id FROM knowledge_base WHERE uuid = %s", (kb_uuid,))
    if not kb:
        return ResponseWrapper.error(message="知识库不存在。")
    
    if kb['user_id'] != int(uid):
        return ResponseWrapper.error(message="您没有权限删除该知识库。")
    
    # 删除知识库
    result = delete("DELETE FROM knowledge_base WHERE uuid = %s", (kb_uuid,))
    
    if result > 0:
        return ResponseWrapper.success(message="知识库删除成功！")
    else:
        return ResponseWrapper.error(message="知识库删除失败。")

# 搜索知识库
@knowledge_base_bp.route('/search', methods=["GET"])
@authorization
def search_knowledge_bases(uid):
    # 获取搜索参数
    keyword = request.args.get('keyword', '')
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    
    if page < 1:
        page = 1
    if page_size < 1 or page_size > 100:
        page_size = 10
    
    offset = (page - 1) * page_size
    
    # 构建搜索条件
    if keyword:
        # 搜索URL中包含关键词的知识库
        knowledge_bases = selist("""SELECT id, url, uuid
                                   FROM knowledge_base 
                                   WHERE user_id = %s AND url LIKE %s
                                   ORDER BY id DESC 
                                   LIMIT %s OFFSET %s""", 
                               (uid, f'%{keyword}%', page_size, offset))
        
        total = select("""SELECT COUNT(*) as count 
                         FROM knowledge_base 
                         WHERE user_id = %s AND url LIKE %s""", 
                      (uid, f'%{keyword}%'))
    else:
        # 如果没有关键词，返回所有知识库
        knowledge_bases = selist("""SELECT id, url, uuid
                                   FROM knowledge_base 
                                   WHERE user_id = %s 
                                   ORDER BY id DESC 
                                   LIMIT %s OFFSET %s""", 
                               (uid, page_size, offset))
        
        total = select("SELECT COUNT(*) as count FROM knowledge_base WHERE user_id = %s", (uid,))
    
    total_count = total['count'] if total else 0
    
    if knowledge_bases is None:
        knowledge_bases = []
    
    return ResponseWrapper.success(data={
        "knowledge_bases": knowledge_bases,
        "total": total_count,
        "page": page,
        "page_size": page_size,
        "keyword": keyword
    }, message="搜索知识库成功！") 