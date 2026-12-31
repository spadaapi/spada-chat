# Spada Chat

> 多助手 AI 对话工作台 · 个人知识库 · 任意 OpenAI / Anthropic 兼容模型接入 · 零依赖本地运行

[![License: MIT](https://img.shields.io/badge/License-MIT-c8ff3d.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-%3E%3D18-3c873a.svg)](https://nodejs.org)
[![Dependencies](https://img.shields.io/badge/dependencies-0-blue.svg)](#快速开始)

![Spada Chat 预览](screenshots/preview-chat.png)

Spada Chat 是一个完全开源的 AI 对话工作台：没有构建步骤、没有 npm 依赖、没有云端账号，克隆下来 `node server.js` 就能用。模型接口地址、密钥、模型名与推理参数全部由使用者自行配置，可接任意 OpenAI 兼容或 Anthropic 兼容服务（包括 SpadaApi 网关、官方 API、自建网关与本地模型）。

## 融合了哪些项目的优点

| 来源 | 借鉴的优点 | 在 Spada Chat 中的落地 |
| --- | --- | --- |
| ChatGPT-NextWeb / NextChat | 开箱即用、极轻、会话管理直接 | 单文件 SPA + 零依赖 Node 代理，一键启动 |
| LobeChat | 助手市场与预设系统提示词 | 内置 8 位预设助手（营销 / 编程 / 翻译 / 产品 / 数据 / 小红书 / SQL 等），点卡片即开新会话 |
| Open WebUI | 个人知识库增强问答 | 本地知识库：文本分块、中英文混合词元检索、回答前自动注入命中片段并显示命中数 |
| 各家在线客户端的不足 | 模型与网关写死、只能看不能用别的 | 接口地址、协议、密钥、模型、温度、top_p、最大 tokens、系统提示词全部可改；无密钥时自动进入演示模式，界面可直接体验 |

## 功能

- **对话**：流式输出、停止生成、重新生成、Markdown 渲染（标题 / 列表 / 粗体 / 行内代码 / 代码块一键复制）、会话重命名与删除、导出 Markdown
- **助手市场**：8 个预设助手，各自带独立系统提示词，点击即开新对话
- **知识库**：粘贴文本或上传 `.txt / .md / .csv / .json`，自动分块索引；提问时按词元重合度取 Top 3 片段注入上下文
- **多模型接入**：OpenAI 兼容（`/chat/completions`）与 Anthropic 兼容（`/messages`）双协议，支持一键拉取模型列表与连接测试
- **隐私**：密钥只保存在本机浏览器 `localStorage` 或项目根目录 `.env`，不会进入任何仓库文件

## 快速开始

```bash
git clone https://github.com/spadaapi/spada-chat.git
cd spada-chat
node server.js          # 或 npm start
# 打开 http://127.0.0.1:8781
```

要求 Node.js ≥ 18（使用内置 `fetch` 与流式响应）。无任何 npm 依赖。

## 接入外部模型接口

启动后点击右上角 **接口与模型**，填写：

| 配置项 | 说明 | 示例 |
| --- | --- | --- |
| 接口地址 Base URL | 模型服务根地址，可带 `/v1`；只填域名会自动补 `/v1`；粘贴完整 `/chat/completions` 也会自动纠正 | `https://spadaapi.com/v1`、`https://api.openai.com/v1`、`https://api.anthropic.com`、`http://127.0.0.1:11434/v1` |
| 协议格式 | `OpenAI 兼容` 走 `/chat/completions`；`Anthropic 兼容` 走 `/messages` | — |
| API Key | 你的密钥；仅保存在浏览器本机 | `sk-…` |
| 模型名称 | 可手填，也可点「拉取模型列表」从接口读取 | `gpt-4o-mini`、`claude-sonnet-4-5`、`deepseek-chat` |
| temperature | 0 – 2，越高越发散 | `0.7` |
| top_p | 0.1 – 1 核采样 | `1.0` |
| 最大输出 tokens | 单次回复上限 | `2048` |
| 系统提示词 | 可选的全局人设，会与助手预设叠加 | — |

也可以把默认值写进 `.env`（复制 `.env.example` 为 `.env`），服务启动时自动带入设置页，**密钥不会硬编码进代码**：

```ini
PORT=8781
DEFAULT_BASE_URL=https://spadaapi.com/v1
DEFAULT_API_KEY=
DEFAULT_MODEL=gpt-4o-mini
DEFAULT_API_STYLE=openai
```

请求链路：浏览器 → 本机 `POST /api/chat`（`server.js`）→ 你的模型接口。代理同时支持 SSE 流式与 JSON 非流式响应，并把上游错误信息原样回传给界面。

## 目录结构

```
spada-chat/
├── server.js              # 零依赖静态服务 + /api/chat /api/models 代理
├── public/
│   ├── index.html         # 单页应用骨架
│   ├── style.css          # 主题样式
│   ├── app.js             # 会话 / 助手 / 知识库 / 设置全部逻辑
│   └── assets/            # spadaapi 标志与 favicon
├── screenshots/           # 界面截图
├── .env.example
├── LICENSE
└── package.json
```

## 开源协议

[MIT](LICENSE) © 2026 spadaapi。项目中的 spadaapi 标志仅用于标识项目来源。
