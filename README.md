# 英语口语助手 (English Speaking Assistant)

一个基于 AI 的英语口语练习应用，帮助用户通过对话练习提升英语口语能力。

## 功能特性

### 核心功能
- **主题选择** - 支持 Travel、Food、Hobbies、Work 等多个主题
- **难度分级** - Beginner、Intermediate、Advanced 三个级别
- **学习模式** - 日常对话、面试模式、口语测试、自由聊天
- **语音输入** - 支持浏览器语音识别功能

### 学习体验
- **智能追问** - 根据回答质量自动追问，模拟真实对话
- **即时纠错** - 实时检测语法错误并提供纠正
- **回答引导** - 短回答时引导用户扩展内容
- **示范回答** - 提供参考答案供学习参考

### 评价体系
- **多维度评分** - Fluency、Vocabulary、Grammar、Sentence Variety
- **错误纠正** - Original → Corrected → Reason 三段式纠错
- **学习总结** - Today's Summary、Strengths、Suggestions、New Expressions
- **练习历史** - 本地存储练习记录

## 技术栈

- **框架**: Next.js 14 + React 18
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **AI**: OpenAI GPT-4 / Kimi
- **测试**: Jest

## 项目结构

```
src/
├── app/
│   ├── api/                    # API 路由
│   │   ├── check-grammar/      # 语法检查
│   │   ├── evaluate/           # 评价体系
│   │   ├── example/            # 示范回答
│   │   ├── follow-up/          # 追问生成
│   │   └── generate-outline/   # 大纲生成
│   ├── page.tsx               # 主页面
│   ├── layout.tsx             # 布局
│   └── globals.css            # 全局样式
├── prompts/                    # Prompt 管理
│   ├── correction.ts          # 语法纠错
│   ├── evaluation.ts          # 评价体系
│   ├── example.ts             # 示范回答
│   ├── followup.ts            # 追问生成
│   └── outline.ts             # 大纲生成
├── lib/
│   └── ai.ts                  # AI 调用封装
└── types/
    └── index.ts               # 类型定义

test/                          # 测试文件
├── api.test.ts               # API 测试
├── follow-up.test.ts         # 追问测试
├── integration.test.ts       # 集成测试
├── learning-enhancement.test.ts  # 学习体验测试
├── session.test.ts           # Session 测试
└── state-machine.test.ts     # 状态机测试
```

## 快速开始

### 环境要求
- Node.js 18+
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 配置环境变量

创建 `.env.local` 文件：

```env
# OpenAI
OPENAI_API_KEY=your_openai_api_key
OPENAI_BASE_URL=https://api.openai.com/v1

# 或使用 Kimi
# OPENAI_API_KEY=your_kimi_api_key
# OPENAI_BASE_URL=https://api.moonshot.cn/v1
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

### 运行测试

```bash
npm test
```

## 使用指南

1. **选择模式** - 选择适合的学习模式（日常/面试/测试/自由）
2. **选择难度** - 根据英语水平选择难度级别
3. **选择主题** - 选择感兴趣的话题
4. **开始练习** - 点击开始练习，系统会生成问题
5. **回答问题** - 可以打字或语音输入回答
6. **查看反馈** - 练习结束后查看评分和纠错

## 核心设计

### 状态机设计
```
MAIN_QUESTION
    ↓ (长回答)
FOLLOW_UP
    ↓
MAIN_QUESTION (下一题) 或 FINISHED
```

### Prompt 工程化
所有 Prompt 独立管理，便于维护和优化：
- `outline.ts` - 生成大纲
- `followup.ts` - 生成追问
- `evaluation.ts` - 评价体系
- `correction.ts` - 语法纠错

### 学习体验增强
- **回答太短** (< 3词) → 引导扩展
- **回答较短** (< 5词) → 要求更长
- **即时鼓励** → 随机短句反馈
- **错误记录** → Session 级别追踪

## 版本历史

### V1 - 基础功能
- 主题选择
- 问题生成
- 聊天循环
- 基础评价

### V2 - 学习体验
- 浏览器语音识别
- 轻度追问系统
- 会话状态机
- Prompt 拆分

### V3 - 学习价值
- 多维度评分
- 错误纠正系统
- 学习总结系统

## 贡献

欢迎提交 Issue 和 Pull Request。

## 许可证

MIT License
