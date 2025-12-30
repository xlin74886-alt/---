import uuid
from flask import Blueprint, request

from utils.bucket import cutalysis_Bucket
from utils.auth import authorization, en_jwt
from utils.db import insert, select, update
from utils.result import ResponseWrapper

user_bp = Blueprint('user', __name__, url_prefix='/user')

# 用户登录
@user_bp.route('/login', methods=["POST"])
def user_login():
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    username = request.json['username']
    password = request.json['password']

    # 获取用户
    user = select("select id, password from user where username=%s", (username,))
    if user and isinstance(user, dict):
        if user['password'] == password:
            # 制作token
            token = en_jwt(user['id'])
            return ResponseWrapper.success(data={"id": user['id'], "token": token}, message="登录成功!")
        else:
            return ResponseWrapper.error(message="密码错误。")
    else:
        uid = insert("""insert into user (id, username, password)
                     values (null, %s, %s)""", (username, password))
        token = en_jwt(uid)
        return ResponseWrapper.success(data={"id": uid, "token": token}, message="登录成功!")

# 获取用户信息
@user_bp.route("/info", methods=["GET"])
@authorization
def user_info(uid):
    data = select("select * from user where id = %s", (uid,))
    if not data:
        return ResponseWrapper.error(message="用户id不存在。")
    return ResponseWrapper.success(data=data)

# 修改用户名
@user_bp.route("/update/username", methods=["PUT"])
@authorization
def user_update_username(uid):
    if not request.json:
        return ResponseWrapper.error(message="请求参数错误。")
    username = request.json["username"]
    if not update("update user set username=%s where id=%s", (username, uid)):
        return ResponseWrapper.error(message="用户id不存在。")
    return ResponseWrapper.success(message="用户名修改成功！")

# 修改用户头像
@user_bp.route("/update/avatar", methods=["PUT"])
@authorization
def user_update_avatar(uid):
    avatar = request.files["avatar"]
    old_avatar = select("select avatar from user where id=%s", (uid,))
    if old_avatar:
        cutalysis_Bucket.del_obj("avatar/" + old_avatar["avatar"])
    cutalysis_Bucket.set_obj(avatar, "avatar/" + str(avatar.filename))
    if not update("update user set avatar=%s where id=%s", (avatar.filename, uid)):
        return ResponseWrapper.error(message="用户id不存在。")
    return ResponseWrapper.success(message="用户头像修改成功！")