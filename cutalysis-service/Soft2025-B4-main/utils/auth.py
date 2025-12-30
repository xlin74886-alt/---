from functools import wraps

import jwt
import datetime

from flask import request

from utils.result import ResponseWrapper

KEY = 'key-of-cutalysis-troissaw'

def en_jwt(uid):
    payload = {
        'uid': str(uid),
        'exp': datetime.datetime.now() + datetime.timedelta(weeks=999),
    }
    return jwt.encode(payload, KEY, algorithm='HS256')

def check_token(token):
    try:
        payload = jwt.decode(token, KEY, algorithms=['HS256'])
        exp = payload.get('exp')
        exp_datetime = datetime.datetime.fromtimestamp(exp)
        return payload.get('uid') if datetime.datetime.now() < exp_datetime else False
    except jwt.ExpiredSignatureError:
        # JWT已经过期
        return False
    except jwt.InvalidTokenError:
        # JWT无效
        return False

def authorization(func):
    @wraps(func)
    def inner(*args, **kwargs):
        token = request.headers.get("Authorization")
        uid = check_token(token)
        if not uid:
            return ResponseWrapper.error(message="身份验证未通过")
        return func(uid, *args, **kwargs)
    return inner