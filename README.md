<div align="center">

# AIController

> 本地 AI 服务管理中心 · Local AI Service Manager

![主界面](./docs/assets/home.png)

![Version](https://img.shields.io/badge/Version-0.0.0-blue?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-macOS-green?style=flat-square)
![Stack](https://img.shields.io/badge/Stack-React%20%2B%20Express-orange?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square)

[功能特性](#-功能特性) · [界面截图](#-界面截图) · [快速开始](#-快速开始) · [API 文档](#-api-文档)

__简体中文__ | [English](./README_EN.md)

</div>

---

## 简介

AIController 是一个本地 AI 服务管理面板，帮助你在一个界面内统一管理 Ollama、OpenClaw、CSGClaw、Hermes 等本地 AI 服务的启动、停止和实时日志监控，同时支持 Claude CLI 别名管理。

| 传统方式 | AIController |
|---------|-------------|
| 多个终端窗口分别启动服务 | 一个界面统一管理所有服务 |
| 手动查看各服务日志 | 实时日志流，一键切换 |
| 记不住各服务端口和地址 | 自动检测，一键打开 Web UI |
| 手动配置 Claude CLI 别名 | 可视化管理，自动生成 zsh 配置 |

---

## 功能特性

### 1. 服务管理
- 自动检测本地已安装的 AI 服务（Ollama、OpenClaw、CSGClaw、CSGHub Lite、Hermes）
- 一键启动 / 停止服务
- 实时状态监控（绿色闪烁 = 运行中）
- 紧凑列表视图，所有服务一屏显示
- 展开查看完整配置（命令、参数、环境变量）

### 2. 实时日志
- Socket.IO 实时推送服务日志
- 支持 stdout / stderr / system 三种日志类型
- 点击服务名即可切换查看对应日志

![日志界面](./docs/assets/logs.png)

### 3. 配置管理
- 可视化编辑服务配置（命令、参数、工作目录、环境变量、Web URL）
- 支持新增 / 编辑 / 删除服务
- 配置持久化到本地 `tools-config.json`

![配置编辑](./docs/assets/config.png)

### 4. Claude 别名管理
- 管理 Claude CLI 的 shell 别名
- 支持自定义 `ANTHROPIC_BASE_URL` 等环境变量
- 自动生成 zsh source 配置行，一键复制

---

## 界面截图

| 服务列表（展开详情） | 配置编辑器 |
|---|---|
| ![详情](./docs/assets/details.png) | ![配置](./docs/assets/config.png) |

---

## 快速开始

### 环境要求

- Node.js 18+
- npm

### 安装

```bash
git clone https://github.com/frankfika/aicontroller.git
cd aicontroller
npm install
```

### 开发模式

```bash
npm run dev
```

前端访问：http://localhost:5173
后端 API：http://localhost:3001

### 生产部署

```bash
# 构建前端
npm run build

# 启动服务（PM2）
npm run pm2:start

# 或直接启动
npm run start:prod
```

---

## API 文档

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health` | 健康检查 |
| GET | `/api/tools/configs` | 获取所有服务配置 |
| POST | `/api/tools/configs` | 新增/更新服务配置 |
| DELETE | `/api/tools/configs/:id` | 删除服务配置 |
| GET | `/api/tools/statuses` | 获取所有服务状态 |
| POST | `/api/tools/start/:id` | 启动服务 |
| POST | `/api/tools/stop/:id` | 停止服务 |
| POST | `/api/tools/refresh` | 刷新服务状态 |
| GET | `/api/aliases` | 获取 Claude 别名列表 |
| POST | `/api/aliases` | 新增/更新别名 |
| DELETE | `/api/aliases/:name` | 删除别名 |

---

## 技术栈

**前端**
- React 18 + TypeScript
- Vite 6
- Tailwind CSS
- Zustand（状态管理）
- Socket.IO Client（实时通信）

**后端**
- Express 4
- Socket.IO 4（WebSocket）
- Node.js child_process（进程管理）

---

## License

MIT
