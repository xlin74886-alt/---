# 小组和小组课程API接口文档

## 认证说明

所有接口都需要在请求头中包含 `Authorization` 字段，值为用户的JWT token。

## 小组相关接口

### 1. 创建小组

**POST** `/group/create`

**请求参数：**
```json
{
  "name": "小组名称",
  "knowledge_graph_id": 1  // 可选，共享知识图谱ID
}
```

**响应：**
```json
{
  "code": 200,
  "message": "小组创建成功！",
  "data": {
    "group_id": 1
  }
}
```

### 2. 获取我的小组列表

**GET** `/group/my`

**响应：**
```json
{
  "code": 200,
  "message": "获取小组列表成功！",
  "data": [
    {
      "id": 1,
      "name": "小组名称",
      "creator_id": 1,
      "knowledge_graph_id": 1,
      "created_at": "2023-01-01 12:00:00",
      "role": "admin",
      "joined_at": "2023-01-01 12:00:00"
    }
  ]
}
```

### 3. 获取小组详情

**GET** `/group/{group_id}`

**响应：**
```json
{
  "code": 200,
  "message": "获取小组详情成功！",
  "data": {
    "id": 1,
    "name": "小组名称",
    "creator_id": 1,
    "knowledge_graph_id": 1,
    "chat_history": [],
    "created_at": "2023-01-01 12:00:00",
    "creator_name": "创建者用户名",
    "members": [
      {
        "user_id": 1,
        "role": "admin",
        "joined_at": "2023-01-01 12:00:00",
        "username": "用户名",
        "avatar": "头像路径"
      }
    ]
  }
}
```

### 4. 更新小组信息

**PUT** `/group/{group_id}`

**请求参数：**
```json
{
  "name": "新的小组名称",
  "knowledge_graph_id": 2
}
```

**权限要求：** 小组管理员或版主

### 5. 删除小组

**DELETE** `/group/{group_id}`

**权限要求：** 小组创建者

### 6. 加入小组

**POST** `/group/{group_id}/join`

### 7. 退出小组

**DELETE** `/group/{group_id}/leave`

**注意：** 创建者不能退出小组

### 8. 移除小组成员

**DELETE** `/group/{group_id}/member/{member_id}`

**权限要求：** 小组管理员或版主

### 9. 更新成员角色

**PUT** `/group/{group_id}/member/{member_id}/role`

**请求参数：**
```json
{
  "role": "member|moderator|admin"
}
```

**权限要求：** 小组管理员

### 10. 发送小组消息

**POST** `/group/{group_id}/chat`

**请求参数：**
```json
{
  "message": "消息内容"
}
```

## 小组课程相关接口

### 1. 创建小组课程

**POST** `/group_course/create`

**请求参数：**
```json
{
  "group_id": 1,
  "course_json": {
    "title": "课程标题",
    "description": "课程描述",
    "chapters": [
      {
        "title": "章节标题",
        "content": "章节内容",
        "duration": 30
      }
    ]
  }
}
```

**权限要求：** 小组管理员或版主

### 2. 获取小组课程列表

**GET** `/group_course/list`

**查询参数：**
- `group_id`: 小组ID（必需）
- `page`: 页码，默认1
- `page_size`: 每页数量，默认10，最大100

**响应：**
```json
{
  "code": 200,
  "message": "获取小组课程列表成功！",
  "data": {
    "courses": [
      {
        "id": 1,
        "course_json": {...},
        "created_by": 1,
        "created_at": "2023-01-01 12:00:00",
        "updated_at": "2023-01-01 12:00:00",
        "creator_name": "创建者用户名"
      }
    ],
    "total": 10,
    "page": 1,
    "page_size": 10
  }
}
```

### 3. 获取小组课程详情

**GET** `/group_course/{course_id}`

**响应：**
```json
{
  "code": 200,
  "message": "获取课程详情成功！",
  "data": {
    "id": 1,
    "group_id": 1,
    "course_json": {
      "title": "课程标题",
      "description": "课程描述",
      "chapters": [...]
    },
    "created_by": 1,
    "created_at": "2023-01-01 12:00:00",
    "updated_at": "2023-01-01 12:00:00",
    "creator_name": "创建者用户名"
  }
}
```

### 4. 更新小组课程

**PUT** `/group_course/{course_id}`

**请求参数：**
```json
{
  "course_json": {
    "title": "更新后的课程标题",
    "description": "更新后的课程描述",
    "chapters": [...]
  }
}
```

**权限要求：** 课程创建者或小组管理员/版主

### 5. 删除小组课程

**DELETE** `/group_course/{course_id}`

**权限要求：** 课程创建者或小组管理员/版主

### 6. 获取我创建的课程列表

**GET** `/group_course/my`

**查询参数：**
- `page`: 页码，默认1
- `page_size`: 每页数量，默认10，最大100

**响应：**
```json
{
  "code": 200,
  "message": "获取我的课程列表成功！",
  "data": {
    "courses": [
      {
        "id": 1,
        "group_id": 1,
        "course_json": {...},
        "created_at": "2023-01-01 12:00:00",
        "updated_at": "2023-01-01 12:00:00",
        "group_name": "小组名称",
        "course_title": "课程标题",
        "course_description": "课程描述"
      }
    ],
    "total": 5,
    "page": 1,
    "page_size": 10
  }
}
```

### 7. 复制课程到其他小组

**POST** `/group_course/{course_id}/copy`

**请求参数：**
```json
{
  "target_group_id": 2
}
```

**权限要求：** 
- 需要是原小组成员
- 需要是目标小组的管理员或版主

## 权限说明

### 小组角色权限
- **admin（管理员）**：所有权限
- **moderator（版主）**：除删除小组外的所有权限
- **member（成员）**：基本权限，可以查看、发送消息

### 课程权限
- **创建课程**：需要是小组管理员或版主
- **修改课程**：课程创建者或小组管理员/版主
- **删除课程**：课程创建者或小组管理员/版主
- **查看课程**：小组成员

## 错误响应格式

```json
{
  "code": 400,
  "message": "错误信息",
  "data": null
}
```

## 常见错误码

- **400**: 请求参数错误
- **401**: 身份验证未通过
- **403**: 没有权限执行该操作
- **404**: 资源不存在
- **500**: 服务器内部错误 