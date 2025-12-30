import json
import datetime
from flask import Blueprint, request

from utils.auth import authorization
from utils.db import insert, select, selist, update, delete
from utils.result import ResponseWrapper

group_course_bp = Blueprint('group_course', __name__, url_prefix='/group_course')

# 创建小组课程
@group_course_bp.route('/create', methods=["POST"])
@authorization
def create_group_course(uid):
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    
    group_id = request.json.get('group_id')
    course_json = request.json.get('course_json')
    
    if not group_id:
        return ResponseWrapper.error(message="小组ID不能为空。")
    
    if not course_json:
        return ResponseWrapper.error(message="课程内容不能为空。")
    
    # 检查用户是否为小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if not member:
        return ResponseWrapper.error(message="您不是该小组成员。")
    
    # 创建小组课程
    course_id = insert("""INSERT INTO group_course (group_id, course_json, created_by) 
                         VALUES (%s, %s, %s)""", 
                      (group_id, json.dumps(course_json), uid))
    
    if course_id:
        return ResponseWrapper.success(data={"course_id": course_id}, message="小组课程创建成功！")
    else:
        return ResponseWrapper.error(message="小组课程创建失败。")

# 获取小组课程列表
@group_course_bp.route('/list', methods=["GET"])
@authorization
def get_group_courses(uid):
    # 从查询参数获取 group_id
    group_id = request.args.get('group_id', type=int)
    if not group_id:
        return ResponseWrapper.error(message="小组ID不能为空。")
    
    # 检查用户是否为小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", (group_id, uid))
    if not member:
        return ResponseWrapper.error(message="您不是该小组成员。")
    
    # 获取分页参数
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    
    if page < 1:
        page = 1
    if page_size < 1 or page_size > 100:
        page_size = 10
    
    offset = (page - 1) * page_size
    
    # 获取小组课程列表
    courses = selist("""SELECT gc.id, gc.course_json, gc.created_by,
                              u.username as creator_name
                       FROM group_course gc 
                       JOIN user u ON gc.created_by = u.id 
                       WHERE gc.group_id = %s 
                       ORDER BY gc.id DESC 
                       LIMIT %s OFFSET %s""", (group_id, page_size, offset))
    
    # 获取总数
    total = select("SELECT COUNT(*) as count FROM group_course WHERE group_id = %s", (group_id,))
    total_count = total['count'] if total else 0
    
    if courses is None:
        courses = []
    
    return ResponseWrapper.success(data={
        "courses": courses,
        "total": total_count,
        "page": page,
        "page_size": page_size
    }, message="获取小组课程列表成功！")

# 获取小组课程详情
@group_course_bp.route('/<int:course_id>', methods=["GET"])
@authorization
def get_group_course_detail(uid, course_id):
    # 获取课程信息
    course = select("""SELECT gc.id, gc.group_id, gc.course_json, gc.created_by,
                             u.username as creator_name
                      FROM group_course gc 
                      JOIN user u ON gc.created_by = u.id 
                      WHERE gc.id = %s""", (course_id,))
    
    if not course:
        return ResponseWrapper.error(message="课程不存在。")
    
    # 检查用户是否为小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", 
                   (course['group_id'], uid))
    if not member:
        return ResponseWrapper.error(message="您不是该小组成员。")
    
    # 解析课程JSON
    try:
        course['course_json'] = json.loads(course['course_json'])
    except:
        course['course_json'] = {}
    
    return ResponseWrapper.success(data=course, message="获取课程详情成功！")

# 更新小组课程
@group_course_bp.route('/<int:course_id>', methods=["PUT"])
@authorization
def update_group_course(uid, course_id):
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    
    course_json = request.json.get('course_json')
    
    if not course_json:
        return ResponseWrapper.error(message="课程内容不能为空。")
    
    # 获取课程信息
    course = select("SELECT group_id, created_by FROM group_course WHERE id = %s", (course_id,))
    if not course:
        return ResponseWrapper.error(message="课程不存在。")
    
    # 检查用户是否为小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", 
                   (course['group_id'], uid))
    if not member:
        return ResponseWrapper.error(message="您不是该小组成员。")
    
    # 检查权限：只有创建者可以修改
    if course['created_by'] != int(uid):
        return ResponseWrapper.error(message="您没有权限修改该课程。")
    
    # 更新课程
    result = update("UPDATE group_course SET course_json = %s WHERE id = %s", 
                   (json.dumps(course_json), course_id))
    
    if result > 0:
        return ResponseWrapper.success(message="课程更新成功！")
    else:
        return ResponseWrapper.error(message="课程更新失败。")

# 删除小组课程
@group_course_bp.route('/<int:course_id>', methods=["DELETE"])
@authorization
def delete_group_course(uid, course_id):
    # 获取课程信息
    course = select("SELECT group_id, created_by FROM group_course WHERE id = %s", (course_id,))
    if not course:
        return ResponseWrapper.error(message="课程不存在。")
    
    # 检查用户是否为小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", 
                   (course['group_id'], uid))
    if not member:
        return ResponseWrapper.error(message="您不是该小组成员。")
    
    # 检查权限：只有创建者可以删除
    if course['created_by'] != int(uid):
        return ResponseWrapper.error(message="您没有权限删除该课程。")
    
    # 删除课程
    result = delete("DELETE FROM group_course WHERE id = %s", (course_id,))
    
    if result > 0:
        return ResponseWrapper.success(message="课程删除成功！")
    else:
        return ResponseWrapper.error(message="课程删除失败。")

# 获取用户创建的课程列表
@group_course_bp.route('/my', methods=["GET"])
@authorization
def get_my_courses(uid):
    # 获取分页参数
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    
    if page < 1:
        page = 1
    if page_size < 1 or page_size > 100:
        page_size = 10
    
    offset = (page - 1) * page_size
    
    # 获取我创建的课程列表
    courses = selist("""SELECT gc.id, gc.group_id, gc.course_json,
                              g.name as group_name
                       FROM group_course gc 
                       JOIN `group` g ON gc.group_id = g.id 
                       WHERE gc.created_by = %s 
                       ORDER BY gc.id DESC 
                       LIMIT %s OFFSET %s""", (uid, page_size, offset))
    
    # 获取总数
    total = select("SELECT COUNT(*) as count FROM group_course WHERE created_by = %s", (uid,))
    total_count = total['count'] if total else 0
    
    if courses is None:
        courses = []
    
    # 解析课程JSON中的基本信息
    for course in courses:
        try:
            course_data = json.loads(course['course_json'])
            course['course_title'] = course_data.get('title', '未命名课程')
            course['course_description'] = course_data.get('description', '')
        except:
            course['course_title'] = '未命名课程'
            course['course_description'] = ''
    
    return ResponseWrapper.success(data={
        "courses": courses,
        "total": total_count,
        "page": page,
        "page_size": page_size
    }, message="获取我的课程列表成功！")

# 复制课程到其他小组
@group_course_bp.route('/<int:course_id>/copy', methods=["POST"])
@authorization
def copy_course_to_group(uid, course_id):
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    
    target_group_id = request.json.get('target_group_id')
    
    if not target_group_id:
        return ResponseWrapper.error(message="目标小组ID不能为空。")
    
    # 获取原课程信息
    course = select("SELECT group_id, course_json FROM group_course WHERE id = %s", (course_id,))
    if not course:
        return ResponseWrapper.error(message="课程不存在。")
    
    # 检查用户是否为原小组成员
    member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", 
                   (course['group_id'], uid))
    if not member:
        return ResponseWrapper.error(message="您不是原小组成员。")
    
    # 检查用户是否为目标小组成员
    target_member = select("SELECT user_id FROM group_member WHERE group_id = %s AND user_id = %s", 
                          (target_group_id, uid))
    if not target_member:
        return ResponseWrapper.error(message="您不是目标小组成员。")
    
    # 复制课程到目标小组
    new_course_id = insert("""INSERT INTO group_course (group_id, course_json, created_by) 
                             VALUES (%s, %s, %s)""", 
                          (target_group_id, course['course_json'], uid))
    
    if new_course_id:
        return ResponseWrapper.success(data={"course_id": new_course_id}, message="课程复制成功！")
    else:
        return ResponseWrapper.error(message="课程复制失败。") 