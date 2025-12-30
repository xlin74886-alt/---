# Cutalysis（万象教析）

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Vue](https://img.shields.io/badge/Vue-3.5.13-4FC08D?logo=vue.js)
![Flask](https://img.shields.io/badge/Flask-3.0.2-000000?logo=flask)
![Tauri](https://img.shields.io/badge/Tauri-2.2.4-FFC131?logo=tauri)

**基于AI技术的智能视频教学分析系统**

[功能特性](#核心功能) • [快速开始](#安装与部署) • [文档](#项目概述) • [贡献](#贡献指南)

</div>

---

## 📋 目录

- [项目概述](#项目概述)
- [技术架构](#技术架构)
- [项目结构](#项目结构)
- [核心功能](#核心功能)
- [技术栈详解](#技术栈详解)
- [安装与部署](#安装与部署)
- [开发指南](#开发指南)
- [API文档](#api文档)
- [数据库设计](#数据库设计)
- [常见问题](#常见问题)

---

## 项目概述

### 项目简介

**Cutalysis（万象教析）** 是一个基于AI技术的智能视频教学分析系统，旨在为教育工作者和学习者提供全方位的视频内容处理和学习辅助工具。系统能够自动处理视频文件，生成字幕、摘要、知识图谱、思维导图、PPT课件等教学资源，并支持多语言翻译、小组协作、知识库管理等高级功能。

### 项目定位

- **目标用户**：教师、学生、教育机构
- **核心价值**：将视频内容快速转化为结构化教学资源
- **应用场景**：
  - 在线课程制作
  - 教学视频分析
  - 知识体系构建
  - 协作学习管理

### 项目特点

- 🎥 **智能视频处理**：自动提取音频、生成字幕、内容分析
- 🤖 **AI驱动**：集成多种AI模型（Whisper、Qwen3、DeepSeek等）
- 📊 **可视化展示**：知识图谱、思维导图、数据可视化
- 👥 **协作功能**：小组管理、课程共享、知识库协作
- 🖥️ **跨平台桌面应用**：基于Tauri构建的原生桌面应用
- 🌐 **多语言支持**：支持中英文翻译

---

## 技术架构

### 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                    前端应用层 (Tauri Desktop)            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Vue 3 UI   │  │  TypeScript  │  │  TailwindCSS │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────┘
                          ↕ HTTP/API
┌─────────────────────────────────────────────────────────┐
│                   后端服务层 (Flask)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │  RESTful API │  │  业务逻辑层   │  │  数据访问层   │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────┘
                          ↕
┌─────────────────────────────────────────────────────────┐
│                   数据处理层                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   FFmpeg     │  │   Whisper    │  │   AI Models  │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────┘
                          ↕
┌─────────────────────────────────────────────────────────┐
│                   存储层                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   MySQL      │  │    Redis     │  │  File System │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### 前后端分离架构

- **前端**：基于Tauri的桌面应用，使用Vue 3 + TypeScript构建
- **后端**：Flask RESTful API服务
- **通信**：HTTP/HTTPS协议，JSON数据格式
- **认证**：JWT Token认证机制

---

## 项目结构

### 前端项目结构 (cutalysis-desktop)

```
cutalysis-desktop/cutalysis-main/
├── src/                          # 前端源代码
│   ├── App.vue                   # 根组件
│   ├── main.ts                   # 应用入口
│   ├── assets/                   # 静态资源
│   ├── components/               # 通用组件
│   ├── models/                   # 数据模型
│   ├── pages/                    # 页面组件
│   │   ├── home/                 # 首页模块
│   │   ├── settings/             # 设置页面
│   │   └── work/                 # 工作区页面
│   ├── service/                  # API服务层
│   ├── store/                    # 状态管理
│   ├── utils/                    # 工具函数
│   └── views/                    # 视图组件
├── src-tauri/                    # Tauri后端
│   ├── src/                      # Rust源代码
│   ├── Cargo.toml                # Rust依赖配置
│   └── tauri.conf.json           # Tauri配置
├── package.json                  # Node.js依赖
├── vite.config.ts                # Vite配置
└── tsconfig.json                 # TypeScript配置
```

### 后端项目结构 (cutalysis-service)

```
cutalysis-service/Soft2025-B4-main/
├── app.py                        # Flask应用入口
├── blue_prints/                  # 蓝图模块（路由）
│   ├── user.py                  # 用户相关接口
│   ├── video.py                 # 视频处理接口
│   ├── task.py                  # 任务管理接口
│   ├── group.py                 # 小组管理接口
│   ├── group_course.py          # 小组课程接口
│   ├── knowledge_base.py        # 知识库接口
│   └── models.py                # 模型管理接口
├── service/                      # 业务服务层
│   ├── audio_service.py         # 音频处理服务
│   ├── ppt_service.py           # PPT生成服务
│   └── task_service.py          # 任务管理服务
├── model/                        # AI模型客户端
├── utils/                        # 工具函数
├── user_data/                   # 用户数据目录
│   ├── uploads/                 # 上传的视频文件
│   ├── output/                  # 处理后的输出文件
│   ├── PPT/                     # 生成的PPT文件
│   └── cache/                   # 缓存文件
├── environment.yml              # Conda环境配置
└── openapi.json                 # OpenAPI文档
```

---

## 核心功能

### 1. 视频处理功能

#### 1.1 视频上传与处理
- **支持格式**：MP4, MOV, AVI, MKV
- **文件大小限制**：最大500MB
- **处理流程**：
  1. 视频文件上传到服务器
  2. 自动创建处理任务
  3. 提取视频音频
  4. 生成字幕文件
  5. 内容分析与处理

#### 1.2 字幕生成
- **技术**：基于Whisper AI模型
- **功能**：
  - 自动语音识别（ASR）
  - 时间轴对齐
  - 多语言支持
  - 字幕纠错（使用AI模型）
- **输出格式**：JSON、VTT、SRT

#### 1.3 内容摘要生成
- **功能**：自动生成视频内容摘要
- **AI模型**：可配置（默认Qwen3:14B）
- **输出**：结构化摘要文本

#### 1.4 关键点提取
- **功能**：提取视频中的关键知识点
- **输出**：知识图谱数据（ECharts格式）

#### 1.5 课程大纲生成
- **功能**：基于视频内容生成课程大纲
- **结构**：章节、内容、时长等

#### 1.6 多语言翻译
- **支持语言**：中文、英文、日文等
- **技术**：AI模型翻译
- **应用场景**：字幕翻译、内容翻译

#### 1.7 PPT自动生成
- **功能**：根据视频内容自动生成PowerPoint演示文稿
- **技术栈**：
  - python-pptx
  - aspose-slides
  - Selenium（浏览器自动化）
- **内容**：包含摘要、关键点、大纲等

### 2. 知识管理功能

#### 2.1 知识图谱
- **可视化**：基于ECharts的交互式图谱
- **数据来源**：视频内容提取的关键概念
- **功能**：
  - 概念节点展示
  - 关系连线
  - 交互式探索

#### 2.2 思维导图
- **技术**：jsmind库
- **功能**：
  - 思维导图编辑
  - 节点管理
  - 导出功能

#### 2.3 知识库管理
- **功能**：
  - 知识库创建与管理
  - 文档上传与存储
  - AI搜索（基于Cloudflare RAG）
  - 向量检索

### 3. 协作功能

#### 3.1 小组管理
- **功能**：
  - 创建/加入/退出小组
  - 成员管理（管理员、版主、成员）
  - 角色权限控制
  - 小组聊天功能
  - 共享知识图谱

#### 3.2 小组课程
- **功能**：
  - 在小组内创建课程
  - 课程共享与协作
  - 课程复制到其他小组
  - 课程编辑权限管理

### 4. 用户功能

#### 4.1 用户认证
- **登录方式**：用户名+密码
- **认证机制**：JWT Token
- **自动注册**：首次登录自动创建账户

#### 4.2 用户信息管理
- **功能**：
  - 查看/修改个人信息
  - 头像上传
  - 角色管理（学生/教师）

### 5. 桌面应用功能

#### 5.1 本地文件管理
- **功能**：
  - 本地视频文件管理
  - 文件上传到服务器
  - 本地存储管理

#### 5.2 FFmpeg集成
- **功能**：
  - 视频格式转换
  - 音频提取
  - 视频处理

#### 5.3 系统集成
- **功能**：
  - 文件系统访问
  - 系统对话框
  - Shell命令执行

---

## 技术栈详解

### 前端技术栈

#### 核心框架
- **Vue 3** (v3.5.13) - Composition API, `<script setup>` 语法
- **Vite** (v6.0.5) - 快速开发服务器，HMR
- **Tauri** (v2.2.4) - 跨平台桌面应用框架
- **Tailwind CSS** (v4.0.0) - 实用优先的CSS框架
- **Pinia** (v2.3.1) - Vue 3状态管理
- **Vue Router** (v4.5.1) - 路由管理
- **ECharts** (v5.6.0) - 数据可视化
- **jsmind** (v0.8.7) - 思维导图

### 后端技术栈

#### Web框架
- **Flask** (v3.0.2) - 轻量级Web框架
- **Gevent WSGIServer** - 异步处理服务器

#### AI/ML框架
- **Faster-Whisper** (v0.10.0) - 语音识别
- **Ollama** (v0.4.8) - 本地大语言模型
- **OpenAI** (v1.61.0) - API调用支持

#### 数据处理
- **FFmpeg** - 视频/音频处理
- **python-pptx** (v1.0.2) - PowerPoint生成
- **aspose-slides** (v25.5.0) - 高级PPT处理

#### 数据库
- **MySQL** - 关系型数据库
- **Redis** (v6.2.0) - 任务队列和缓存

#### 对象存储
- **阿里云OSS** - 文件存储
- **Cloudflare RAG** - 向量检索和AI搜索

### Rust后端（Tauri）

#### 核心依赖
- **Tauri** (v2.2.4)
- **Tokio** (v1.45.0) - 异步运行时
- **Serde** - 序列化/反序列化

---

## 安装与部署

### 环境要求

#### 前端环境
- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- **Rust** >= 1.77.2
- **Tauri CLI**

#### 后端环境
- **Python** 3.10
- **Conda**（推荐使用Conda管理环境）
- **Redis** Server
- **MySQL** 数据库
- **FFmpeg**
- **Ollama**（用于本地AI模型）
- **Microsoft Edge**（用于PPT生成）

### 前端安装步骤

#### 1. 安装Node.js依赖

```bash
cd cutalysis-desktop/cutalysis-main
npm install
```

#### 2. 安装Rust和Tauri CLI

```bash
# 安装Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# 安装Tauri CLI
npm install -g @tauri-apps/cli
```

#### 3. 开发模式运行

```bash
npm run tauri dev
```

#### 4. 生产构建

```bash
npm run tauri build
```

### 后端安装步骤

#### 1. 创建Conda环境

```bash
cd cutalysis-service/Soft2025-B4-main
conda env create -f environment.yml
conda activate video
```

#### 2. 安装Redis

**Windows:**
```bash
# 下载Redis for Windows
# 或使用WSL安装
```

**Linux/macOS:**
```bash
sudo apt-get install redis-server  # Ubuntu/Debian
brew install redis                 # macOS
```

#### 3. 安装MySQL

创建数据库并配置连接信息。

#### 4. 安装Ollama

```bash
# 下载并安装Ollama
# https://ollama.ai/

# 拉取模型
ollama pull qwen3:14b
```

#### 5. 配置环境变量

创建`.env`文件或修改配置文件：
- 数据库连接信息
- Redis连接信息
- 阿里云OSS配置
- Cloudflare RAG配置
- AI模型API密钥

#### 6. 启动服务

```bash
# 启动Redis
redis-server

# 启动Ollama（如果需要）
ollama serve

# 启动Flask应用
python app.py
```

服务将在 `http://localhost:5000` 启动。

### 数据库初始化

执行SQL脚本创建必要的表结构：
- user（用户表）
- group（小组表）
- group_member（小组成员表）
- group_course（小组课程表）
- knowledge_base（知识库表）
- 其他相关表

---

## 开发指南

### 前端开发

#### 项目结构说明
- `src/pages/`：页面组件，按功能模块组织
- `src/components/`：可复用的UI组件
- `src/service/`：API服务层，封装HTTP请求
- `src/store/`：状态管理，使用Pinia
- `src/utils/`：工具函数

#### 添加新页面
1. 在`src/pages/`下创建新的页面组件
2. 路由会自动根据文件结构生成
3. 在导航菜单中添加链接

#### 添加新API
1. 在`src/service/`下创建或修改服务文件
2. 使用`http.ts`中的请求方法
3. 定义TypeScript类型

#### 状态管理
使用Pinia创建store：
```typescript
import { defineStore } from 'pinia'

export const useMyStore = defineStore('myStore', {
  state: () => ({
    // 状态
  }),
  actions: {
    // 操作
  }
})
```

### 后端开发

#### 添加新API接口
1. 在`blue_prints/`下创建或修改蓝图文件
2. 定义路由和视图函数
3. 使用`ResponseWrapper`统一响应格式

#### 添加新服务
1. 在`service/`下创建服务类
2. 实现业务逻辑
3. 在蓝图或任务服务中调用

#### 使用AI模型
```python
from model.config import get_config

config = get_config()
client = config.client

response = client.generate(
    model_name="qwen3",
    prompt="你的提示词",
    system="系统提示"
)
```

#### 任务处理
使用Redis任务队列处理异步任务：
```python
from service.task_service import task_service

task_id = task_service.create_task(...)
status = task_service.get_task_status(task_id)
```

### Tauri开发

#### Rust后端功能
在`src-tauri/src/`下添加Rust代码：
- 文件系统操作
- FFmpeg调用
- 系统集成

#### 前端调用Rust
```typescript
import { invoke } from '@tauri-apps/api/core'

const result = await invoke('my_command', { param: 'value' })
```

---

## API文档

### 认证

所有需要认证的接口都需要在请求头中包含：
```
Authorization: Bearer <token>
```

### 用户接口

#### 登录
```
POST /user/login
Body: { "username": "string", "password": "string" }
Response: { "code": 200, "data": { "id": int, "token": "string" } }
```

#### 获取用户信息
```
GET /user/info
Headers: Authorization: Bearer <token>
Response: { "code": 200, "data": { ... } }
```

### 视频处理接口

#### 上传并处理视频
```
POST /task/process
Body: FormData { file: File }
Response: { "code": 200, "data": { "task_id": "string" } }
```

#### 获取任务状态
```
GET /task/status?task_id=<task_id>
Response: { "code": 200, "data": { "status": "string", ... } }
```

#### 获取字幕
```
GET /subtitle?filename=<filename>
Response: { "code": 200, "data": { "transcript": { ... } } }
```

#### 获取摘要
```
GET /summary?filename=<filename>
Response: { "code": 200, "data": { "summary": "string" } }
```

#### 获取知识图谱
```
GET /extract?filename=<filename>
Response: { "code": 200, "data": { "nodes": [...], "links": [...] } }
```

#### 获取课程大纲
```
GET /syllabus?filename=<filename>
Response: { "code": 200, "data": { "syllabus": {...} } }
```

#### 翻译
```
POST /translate
Body: { "filename": "string", "target_language": "en|ja|zh" }
Response: { "code": 200, "data": { "translated": "string" } }
```

#### 生成PPT
```
POST /generate_ppt
Body: { "filename": "string" }
Response: { "code": 200, "data": { "ppt_filename": "string" } }
```

### 小组接口

#### 创建小组
```
POST /group/create
Body: { "name": "string", "knowledge_graph_id": int }
Response: { "code": 200, "data": { "group_id": int } }
```

#### 获取我的小组
```
GET /group/my
Response: { "code": 200, "data": [...] }
```

#### 加入小组
```
POST /group/{group_id}/join
Response: { "code": 200, "message": "成功" }
```

### 知识库接口

#### AI搜索
```
POST /knowledge_base/aisearch
Body: { "query": "string", "uuid": "string" }
Response: Stream (SSE)
```

详细API文档请参考：
- `cutalysis-service/Soft2025-B4-main/API_DOCS.md`
- `cutalysis-service/Soft2025-B4-main/openapi.json`

---

## 数据库设计

### 主要数据表

#### user（用户表）
- `id`: 主键
- `username`: 用户名
- `password`: 密码
- `avatar`: 头像URL
- `role`: 角色（student/teacher）

#### group（小组表）
- `id`: 主键
- `name`: 小组名称
- `creator_id`: 创建者ID
- `knowledge_graph_id`: 共享知识图谱ID
- `created_at`: 创建时间

#### group_member（小组成员表）
- `id`: 主键
- `group_id`: 小组ID
- `user_id`: 用户ID
- `role`: 角色（admin/moderator/member）
- `joined_at`: 加入时间

#### group_course（小组课程表）
- `id`: 主键
- `group_id`: 小组ID
- `course_json`: 课程JSON数据
- `created_by`: 创建者ID
- `created_at`: 创建时间
- `updated_at`: 更新时间

#### knowledge_base（知识库表）
- `id`: 主键
- `uuid`: 知识库UUID
- `name`: 知识库名称
- `user_id`: 所有者ID
- `created_at`: 创建时间

---

## 常见问题

### 前端问题

#### Q: Tauri应用无法启动
A: 检查Rust环境是否正确安装，运行`rustc --version`确认。

#### Q: 开发服务器端口被占用
A: 修改`vite.config.ts`中的`server.port`配置。

#### Q: 构建失败
A: 检查Node.js版本，确保>=18.0.0。

### 后端问题

#### Q: Redis连接失败
A: 确认Redis服务已启动，检查`REDIS_URL`配置。

#### Q: Ollama模型无法加载
A: 确认Ollama服务运行中，检查模型是否已下载。

#### Q: FFmpeg命令执行失败
A: 确认FFmpeg已正确安装并在PATH中。

#### Q: 视频处理超时
A: 增加任务超时时间，或优化视频处理流程。

### 部署问题

#### Q: 生产环境性能优化
A: 
- 使用Nginx反向代理
- 启用Gzip压缩
- 配置Redis持久化
- 使用CDN加速静态资源

#### Q: 跨域问题
A: 后端已配置CORS，如仍有问题检查Nginx配置。

---

## 项目特色

### 1. 智能化处理
- 全自动视频内容分析
- AI驱动的字幕生成和纠错
- 智能内容提取和结构化

### 2. 可视化展示
- 交互式知识图谱
- 思维导图编辑
- 数据可视化图表

### 3. 协作学习
- 小组管理和权限控制
- 课程共享和协作编辑
- 知识库共享

### 4. 跨平台支持
- 基于Tauri的桌面应用
- 原生性能
- 跨平台部署

### 5. 可扩展架构
- 模块化设计
- 插件化AI模型支持
- 灵活的配置系统

---

## 未来规划

### 功能扩展
- [ ] 支持更多视频格式
- [ ] 实时字幕显示
- [ ] 视频片段剪辑
- [ ] 多语言界面
- [ ] 移动端应用

### 性能优化
- [ ] 视频处理性能优化
- [ ] 缓存机制优化
- [ ] 数据库查询优化

### 用户体验
- [ ] 更丰富的UI组件
- [ ] 主题切换
- [ ] 快捷键支持
- [ ] 操作引导

---

## 贡献指南

欢迎贡献代码！请遵循以下步骤：

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建Pull Request

---

## 许可证

请查看项目根目录下的LICENSE文件。

---

## 联系方式

如有问题或建议，请通过以下方式联系：
- 项目Issues
- 邮箱联系

---

<div align="center">

**文档版本**: 1.0.0  
**最后更新**: 2025年

*本文档持续更新中，如有疑问请及时反馈。*

Made with ❤️ by Cutalysis Team

</div>

