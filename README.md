# Highlight AI API

安全、可靠的AI模型代理服务，提供OpenAI兼容接口。

## 功能特性

### 🚀 核心功能
- **API Key生成**: 通过授权代码安全生成API密钥
- **模型验证**: 实时验证API Key有效性并显示可用模型
- **多模型支持**: 支持多个AI模型提供商
- **OpenAI兼容**: 完全兼容OpenAI API接口规范

### 🔧 开发环境功能
- **系统日志查看器**: 实时查看系统日志，支持多维度过滤
- **日志管理**: 日志统计、文件管理、清理和轮换功能
- **环境检测**: 自动识别开发/生产环境，动态调整功能显示

### 🛡️ 安全特性
- **环境隔离**: 生产环境自动禁用敏感功能
- **权限控制**: 基于API Key的访问控制
- **日志保护**: 生产环境禁止日志文件访问

## 环境说明

### 开发环境
- **域名特征**: `preview-*.space.z.ai` 或本地开发
- **功能显示**: 主要功能 + 系统日志
- **访问权限**: 完整功能访问

### 生产环境  
- **域名特征**: `*.space.z.ai`（非preview开头）
- **功能显示**: 仅主要功能
- **安全限制**: 系统日志功能禁用

## 快速开始

### 1. 获取API Key

1. 点击"打开登录页面"按钮
2. 完成登录流程
3. 复制浏览器地址栏中的授权代码（code参数值）
4. 粘贴授权代码到输入框并生成API Key

### 2. 验证API Key

1. 将生成的API Key粘贴到验证输入框
2. 点击"测试"按钮
3. 查看可用模型列表

### 3. 使用API

```bash
# 获取模型列表
curl -H "Authorization: Bearer YOUR_API_KEY" \
     https://your-domain.com/api/v1/models

# 聊天完成
curl -H "Authorization: Bearer YOUR_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "model": "gpt-4o",
       "messages": [{"role": "user", "content": "Hello!"}]
     }' \
     https://your-domain.com/api/v1/chat/completions
```

## API 端点

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/health` | GET | 健康检查 |
| `/api/v1/models` | GET | 获取模型列表 |
| `/api/v1/chat/completions` | POST | 聊天完成 |
| `/api/login` | POST | 登录获取用户信息 |

## 系统日志功能（开发环境）

### 日志查看器
- **日期过滤**: 按日期选择日志文件
- **级别过滤**: 支持ERROR、WARN、INFO、DEBUG级别
- **行数控制**: 可选择显示50/100/200/500行
- **归档支持**: 可选择包含归档日志文件

### 日志管理
- **统计信息**: 文件数量、总大小、最早/最新文件
- **文件列表**: 所有日志文件的详细信息
- **清理操作**: 清理过期日志文件
- **轮换操作**: 手动触发日志轮换

## 技术栈

- **框架**: Next.js 15 + TypeScript
- **样式**: Tailwind CSS + shadcn/ui
- **组件**: React 18 + Lucide Icons
- **通知**: Sonner
- **日志**: 自定义日志系统

## 部署说明

### 环境要求
- Node.js 18+
- 支持Next.js的托管平台

### 部署步骤
1. 克隆代码仓库
2. 安装依赖：`npm install`
3. 构建项目：`npm run build`
4. 启动服务：`npm start`

### 注意事项
- 生产环境会自动禁用系统日志功能
- 确保域名配置正确以触发环境检测
- 日志文件需要有适当的读写权限

## 开发指南

### 本地开发
```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 代码检查
npm run lint
```

### 项目结构
```
src/
├── app/                 # Next.js App Router
│   ├── api/            # API 路由
│   └── page.tsx        # 主页面
├── components/         # React 组件
│   └── ui/            # shadcn/ui 组件
├── lib/               # 工具库
└── ...
```

## 贡献

项目开源，欢迎贡献代码和建议！

## 许可证

MIT License

## 作者

由 [三文鱼](https://linux.do/u/462642146/summary) 开发

---

🐟 感谢使用 Highlight 2 API 代理服务