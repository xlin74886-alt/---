import json
from flask import Blueprint, request

from utils.auth import authorization
from utils.db import insert, select, selist, update, delete
from utils.result import ResponseWrapper

group_bp = Blueprint('group', __name__, url_prefix='/group')

# 创建小组
@group_bp.route('/create', methods=["POST"])
@authorization
def create_group(uid):
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    
    name = request.json.get('name')
    knowledge_graph_id = request.json.get('knowledge_graph_id')
    
    if not name:
        return ResponseWrapper.error(message="小组名称不能为空。")
    
    # 创建小组
    group_id = insert("""INSERT INTO `group` (name, creator_id, knowledge_graph_id, chat_history) 
                        VALUES (%s, %s, %s, %s)""", 
                     (name, uid, knowledge_graph_id, json.dumps([])))
    
    if group_id:
        # 创建者自动加入小组，并设置为 owner 角色
        insert("""INSERT INTO group_member (group_id, user_id, role) 
                 VALUES (%s, %s, %s)""", (group_id, uid, 'owner'))
        
        return ResponseWrapper.success(data={"group_id": group_id}, message="小组创建成功！")
    else:
        return ResponseWrapper.error(message="小组创建失败。")

# 获取我的小组列表
@group_bp.route('/my', methods=["GET"])
@authorization
def get_my_groups(uid):
    groups = selist("""SELECT g.id, g.name, g.creator_id, g.knowledge_graph_id
                      FROM `group` g 
                      JOIN group_member gm ON g.id = gm.group_id 
                      WHERE gm.user_id = %s""", (uid,))
    
    if groups is None:
        groups = []
    
    return ResponseWrapper.success(data=groups, message="获取小组列表成功！")

# 获取小组详情
@group_bp.route('/detail', methods=["GET"])
@authorization
def get_group_detail(uid):
    group_id = request.args.get('group_id')
    # 检查用户是否为小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if not member:
        return ResponseWrapper.error(message="您不是该小组成员。")
    
    # 获取小组信息
    group = select("""SELECT g.id, g.name, g.creator_id, g.knowledge_graph_id, g.chat_history,
                            u.username as creator_name
                     FROM `group` g 
                     JOIN user u ON g.creator_id = u.id 
                     WHERE g.id = %s""", (group_id,))
    
    if not group:
        return ResponseWrapper.error(message="小组不存在。")
    
    # 获取小组成员
    members = selist("""SELECT gm.user_id, gm.role, u.username, u.avatar
                       FROM group_member gm 
                       JOIN user u ON gm.user_id = u.id 
                       WHERE gm.group_id = %s""", (group_id,))
    
    group['members'] = members if members else []
    
    return ResponseWrapper.success(data=group, message="获取小组详情成功！")

# 更新小组信息
@group_bp.route('/update', methods=["PUT"])
@authorization
def update_group(uid):
    group_id = request.args.get('group_id')
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    
    name = request.json.get('name')
    knowledge_graph_id = request.json.get('knowledge_graph_id')
    
    if not name:
        return ResponseWrapper.error(message="小组名称不能为空。")
    
    # 检查用户是否为小组创建者或管理员
    member = select("SELECT role FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if not member or member['role'] not in ['owner', 'admin']:
        return ResponseWrapper.error(message="您没有权限修改该小组。")
    
    # 更新小组信息
    result = update("UPDATE `group` SET name = %s, knowledge_graph_id = %s WHERE id = %s", 
                   (name, knowledge_graph_id, group_id))
    
    if result > 0:
        return ResponseWrapper.success(message="小组信息更新成功！")
    else:
        return ResponseWrapper.error(message="小组不存在或更新失败。")

# 删除小组
@group_bp.route('/delete', methods=["DELETE"])
@authorization
def delete_group(uid):
    group_id = request.args.get('group_id')
    # 检查用户是否为小组创建者
    group = select("SELECT creator_id FROM `group` WHERE id = %s", (group_id,))
    if not group or group['creator_id'] != int(uid):
        return ResponseWrapper.error(message="您没有权限删除该小组。")
    
    # 删除小组成员
    delete("DELETE FROM group_member WHERE group_id = %s", (group_id,))
    
    # 删除小组课程
    delete("DELETE FROM group_course WHERE group_id = %s", (group_id,))
    
    # 删除小组
    result = delete("DELETE FROM `group` WHERE id = %s", (group_id,))
    
    if result > 0:
        return ResponseWrapper.success(message="小组删除成功！")
    else:
        return ResponseWrapper.error(message="小组删除失败。")

# 加入小组
@group_bp.route('/join', methods=["POST"])
@authorization
def join_group(uid):
    group_id = request.args.get('group_id')
    # 检查小组是否存在
    group = select("SELECT id FROM `group` WHERE id = %s", (group_id,))
    if not group:
        return ResponseWrapper.error(message="小组不存在。")
    
    # 检查用户是否已经是小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if member:
        return ResponseWrapper.error(message="您已经是该小组成员。")
    
    # 加入小组，默认角色为 member
    result = insert("INSERT INTO group_member (group_id, user_id, role) VALUES (%s, %s, %s)", 
                   (group_id, uid, 'member'))
    
    if result:
        return ResponseWrapper.success(message="加入小组成功！")
    else:
        return ResponseWrapper.error(message="加入小组失败。")

# 退出小组
@group_bp.route('/leave', methods=["DELETE"])
@authorization
def leave_group(uid):
    group_id = request.args.get('group_id')
    # 检查用户是否为小组成员
    member = select("SELECT user_id, role FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if not member:
        return ResponseWrapper.error(message="您不是该小组成员。")
    
    # 检查是否为创建者（owner）
    if member['role'] == 'owner':
        return ResponseWrapper.error(message="小组创建者不能退出小组，请先转让小组或删除小组。")
    
    # 退出小组
    result = delete("DELETE FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    
    if result > 0:
        return ResponseWrapper.success(message="退出小组成功！")
    else:
        return ResponseWrapper.error(message="退出小组失败。")

# 移除小组成员
@group_bp.route('/remove_member', methods=["DELETE"])
@authorization
def remove_member(uid):
    group_id = request.args.get('group_id')
    member_id = request.args.get('member_id')
    
    # 检查用户是否为小组成员且有管理权限
    member = select("SELECT role FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if not member or member['role'] not in ['owner', 'admin']:
        return ResponseWrapper.error(message="您没有权限移除成员。")
    
    # 检查要移除的成员角色
    target_member = select("SELECT role FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, member_id))
    if not target_member:
        return ResponseWrapper.error(message="要移除的成员不存在。")
    
    # 不能移除 owner
    if target_member['role'] == 'owner':
        return ResponseWrapper.error(message="不能移除小组创建者。")
    
    # 移除成员
    result = delete("DELETE FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, member_id))
    
    if result > 0:
        return ResponseWrapper.success(message="成员移除成功！")
    else:
        return ResponseWrapper.error(message="成员移除失败。")

# 更新小组聊天记录
@group_bp.route('/chat', methods=["POST"])
@authorization
def update_chat_history(uid):
    group_id = request.args.get('group_id')
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    
    # 检查用户是否为小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if not member:
        return ResponseWrapper.error(message="您不是该小组成员。")
    
    message = request.json.get('message')
    if not message:
        return ResponseWrapper.error(message="消息内容不能为空。")
    
    # 获取当前聊天记录
    group = select("SELECT chat_history FROM `group` WHERE id = %s", (group_id,))
    if not group:
        return ResponseWrapper.error(message="小组不存在。")
    
    # 解析聊天记录
    chat_history = json.loads(group['chat_history']) if group['chat_history'] else []
    
    # 添加新消息
    new_message = {
        "user_id": int(uid),
        "message": message
    }
    chat_history.append(new_message)
    
    # 只保留最近100条消息
    if len(chat_history) > 100:
        chat_history = chat_history[-100:]
    
    # 更新聊天记录
    result = update("UPDATE `group` SET chat_history = %s WHERE id = %s", 
                   (json.dumps(chat_history), group_id))
    
    if result > 0:
        return ResponseWrapper.success(message="消息发送成功！")
    else:
        return ResponseWrapper.error(message="消息发送失败。")

# 设置成员角色
@group_bp.route('/set_role', methods=["PUT"])
@authorization
def set_member_role(uid):
    group_id = request.args.get('group_id')
    member_id = request.args.get('member_id')
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    
    new_role = request.json.get('role')
    if new_role not in ['owner', 'admin', 'member']:
        return ResponseWrapper.error(message="角色参数错误。")
    
    # 检查用户是否为小组创建者
    member = select("SELECT role FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if not member or member['role'] != 'owner':
        return ResponseWrapper.error(message="只有小组创建者可以设置成员角色。")
    
    # 不能修改自己的角色
    if str(uid) == str(member_id):
        return ResponseWrapper.error(message="不能修改自己的角色。")
    
    # 更新成员角色
    result = update("UPDATE group_member SET role = %s WHERE group_id = %s AND user_id = %s", 
                   (new_role, group_id, member_id))
    
    if result > 0:
        return ResponseWrapper.success(message="成员角色设置成功！")
    else:
        return ResponseWrapper.error(message="成员角色设置失败。") 