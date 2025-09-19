# AI Agent 开发指南

本文档为 AI Agent 提供项目的完整架构、开发规范和 UI 设计规范，确保 AI 能够准确理解项目结构并按照既定规范进行开发。

## 📋 项目概述

### 项目信息
- **项目名称**: Next.js Tailwind shadcn TypeScript 项目
- **版本**: 0.1.0
- **类型**: AI 模型代理服务 - Highlight AI API
- **主要功能**: 提供 OpenAI 兼容的 AI 模型接口代理服务
- **运行环境**: Kubernetes 容器环境，Debian 12，4核CPU，8GB内存

### 技术栈
- **框架**: Next.js 15 (App Router)
- **语言**: TypeScript 5
- **样式**: Tailwind CSS 4
- **组件库**: shadcn/ui (New York 风格)
- **数据库**: Prisma ORM + SQLite
- **状态管理**: Zustand + TanStack Query
- **认证**: NextAuth.js v4
- **实时通信**: Socket.IO
- **AI SDK**: z-ai-web-dev-sdk
- **日志管理**: 自研日志系统，支持自动轮换和清理

## 🏗️ 项目架构

### 目录结构
```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API 路由
│   │   ├── login/         # 登录相关 API
│   │   │   └── route.ts   # Highlight AI 登录服务
│   │   ├── logs/          # 日志查看 API
│   │   │   ├── route.ts   # 日志查询服务
│   │   │   └── manage/    # 日志管理服务
│   │   │       └── route.ts
│   │   ├── v1/            # OpenAI 兼容 API
│   │   │   ├── chat/
│   │   │   │   └── completions/route.ts
│   │   │   └── models/
│   │   │       └── route.ts
│   │   └── health/        # 健康检查
│   │       └── route.ts
│   ├── layout.tsx         # 根布局
│   ├── page.tsx           # 主页面
│   ├── globals.css        # 全局样式
│   └── logs/              # 日志管理页面
│       └── page.tsx
├── components/            # React 组件
│   ├── ui/               # shadcn/ui 基础组件 (40+ 个组件)
│   ├── logs-viewer.tsx   # 日志查看器组件
│   └── logs-manager.tsx  # 日志管理器组件
├── hooks/                # 自定义 Hooks
│   ├── use-mobile.ts     # 移动端检测
│   └── use-toast.ts      # Toast 通知
├── lib/                  # 工具库
│   ├── db.ts            # 数据库连接 (Prisma)
│   ├── logger.ts        # 日志记录系统
│   ├── log-manager.ts   # 日志管理核心模块
│   ├── simple-logger.ts # 简单日志工具 (避免循环依赖)
│   ├── utils.ts         # 通用工具函数
│   ├── highlight-*.ts   # Highlight AI 服务
│   └── socket.ts        # Socket.IO 配置
└── prisma/               # 数据库模式
    └── schema.prisma
```

### 核心模块

#### 1. Highlight AI 服务模块
- **文件**: `src/lib/highlight-service.ts`
- **功能**: Highlight AI API 的封装，包括登录、token 管理、模型获取等
- **关键特性**:
  - PBKDF2 密钥派生
  - AES-CBC 加密
  - 自动 token 刷新
  - 错误处理和重试机制
  - 支持多种 AI 模型提供商

#### 2. 日志系统模块
- **核心文件**: 
  - `src/lib/logger.ts` - 日志记录工具
  - `src/lib/log-manager.ts` - 日志管理核心
  - `src/lib/simple-logger.ts` - 简单日志工具
- **支持级别**: ERROR, WARN, INFO, DEBUG
- **特性**:
  - 文件日志记录（按日期分割）
  - 控制台输出
  - 结构化数据支持
  - 上下文标记
  - 自动文件轮换 (10MB 限制)
  - 自动清理 (7天保留期)
  - 归档机制

#### 3. 日志查看器模块
- **文件**: `src/components/logs-viewer.tsx`
- **功能**: Web 界面日志查看器
- **特性**:
  - 日期过滤
  - 日志级别过滤 (ERROR, WARN, INFO, DEBUG, ALL)
  - 行数限制
  - 时间倒序排列
  - 实时刷新
  - 日志导出
  - 归档文件支持
  - 友好的错误提示 (404 处理)

#### 4. 日志管理模块
- **文件**: `src/components/logs-manager.tsx`
- **功能**: 日志文件管理界面
- **特性**:
  - 文件统计信息
  - 文件列表展示
  - 手动清理和轮换
  - 可视化数据展示

#### 5. 数据库模块
- **文件**: `src/lib/db.ts`
- **ORM**: Prisma
- **数据库**: SQLite
- **模式**: `prisma/schema.prisma`
- **当前模型**: User, Post (可扩展)

### 配置管理

#### 1. 日志配置
```typescript
export const LOG_CONFIG = {
  RETENTION_DAYS: 7,           // 保留天数
  MAX_FILE_SIZE_MB: 10,        // 单个文件大小限制 (MB)
  ARCHIVE_DIR: 'archive',      // 归档目录
  LOGS_DIR: 'logs',           // 日志目录
  SIZE_CHECK_INTERVAL: 60000,  // 文件大小检查间隔 (1分钟)
  CLEANUP_INTERVAL: 3600000,   // 清理检查间隔 (1小时)
} as const;
```

#### 2. 服务器配置
- **开发环境**: nodemon + tsx 热重载
- **生产环境**: tsx 直接运行
- **端口**: 3000
- **日志输出**: 控制台 + 文件

## 🎨 UI 设计规范

### 设计原则

#### 1. 色彩系统
- **基础色系**: 使用 Tailwind CSS 内置变量和 oklch 颜色空间
- **颜色变量**:
  ```css
  --background: oklch(1 0 0)           /* 背景色 */
  --foreground: oklch(0.145 0 0)        /* 前景色 */
  --primary: oklch(0.205 0 0)           /* 主色 */
  --secondary: oklch(0.97 0 0)         /* 次要色 */
  --accent: oklch(0.97 0 0)            /* 强调色 */
  --destructive: oklch(0.577 0.245 27.325)  /* 破坏性色 */
  ```

#### 2. 主题支持
- **深色模式**: 完整支持，通过 `.dark` 类控制
- **主题切换**: 支持系统主题和手动切换
- **CSS 变量**: 统一的颜色管理，支持 oklch 颜色空间

#### 3. 圆角系统
- **基础圆角**: `--radius: 0.625rem`
- **变体**: `sm` (calc(var(--radius) - 4px)), `md` (calc(var(--radius) - 2px)), `lg` (var(--radius)), `xl` (calc(var(--radius) + 4px))

### 组件设计规范

#### 1. Card 组件
```typescript
// 标准结构
<Card>
  <CardHeader>
    <CardTitle>标题</CardTitle>
    <CardDescription>描述</CardDescription>
  </CardHeader>
  <CardContent>
    {/* 内容 */}
  </CardContent>
</Card>
```

**设计规范**:
- 使用渐变背景的头部 (推荐用于功能区分)
- 一致的 padding: `p-6` / `px-6 py-4`
- 圆角: `rounded-xl`
- 阴影: `shadow-sm`
- 渐变配色方案:
  - 蓝色系: `from-blue-50 to-indigo-50` (主要功能)
  - 绿色系: `from-green-50 to-emerald-50` (验证功能)
  - 紫色系: `from-purple-50 to-pink-50` (展示功能)

#### 2. Button 组件
```typescript
// 变体选项
<Button variant="default" size="default">默认按钮</Button>
<Button variant="outline" size="sm">轮廓按钮</Button>
<Button variant="destructive" size="lg">破坏性按钮</Button>
```

**设计规范**:
- **变体**: `default`, `outline`, `secondary`, `ghost`, `link`, `destructive`
- **尺寸**: `default` (h-9), `sm` (h-8), `lg` (h-10), `icon` (size-9)
- **间距**: 内部 gap-2
- **图标**: 统一大小 `h-4 w-4` 或 `h-5 w-5`
- **加载状态**: 使用 `Loader2` 图标 + `animate-spin` 类

#### 3. Input 组件
**设计规范**:
- 高度: `h-9`
- 圆角: `rounded-md`
- 边框: `border`
- 状态: `focus-visible:border-ring focus-visible:ring-ring/50`
- 响应式宽度: `w-auto` 用于日期选择器，`w-20` 用于行数输入

#### 4. Badge 组件
**设计规范**:
- 用于状态显示和标签
- 变体: `default`, `secondary`, `destructive`, `outline`
- 尺寸: `text-xs`
- 状态颜色:
  - 错误: `text-red-600 bg-red-50 border-red-200`
  - 警告: `text-amber-600 bg-amber-50 border-amber-200`
  - 信息: `text-blue-600 bg-blue-50 border-blue-200`
  - 调试: `text-gray-600 bg-gray-50 border-gray-200`

#### 5. Select 组件
**设计规范**:
- 固定宽度: `w-32`
- 触发器: `SelectTrigger` + `SelectValue`
- 内容: `SelectContent` + `SelectItem`
- 图标: 使用 `Filter`, `Archive`, `Calendar` 等 Lucide 图标

### 布局规范

#### 1. 间距系统
- **基础间距**: 4px 基础单位
- **常用间距**: `gap-4` (16px), `gap-6` (24px), `gap-8` (32px)
- **内边距**: `p-4` (16px), `p-6` (24px)

#### 2. 响应式设计
- **断点**: `sm:`, `md:`, `lg:`, `xl:`
- **移动优先**: 从小屏幕开始设计
- **容器**: `container mx-auto px-4 py-8 max-w-7xl`
- **网格系统**: 
  ```typescript
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
    <div className="lg:col-span-1">左侧</div>
    <div className="lg:col-span-2">右侧</div>
  </div>
  ```

#### 3. 弹性布局
```typescript
// 控制面板布局
<div className="flex flex-wrap gap-4 items-center">
  <div className="flex items-center gap-2">
    <Icon className="h-4 w-4" />
    <Component />
  </div>
</div>
```

### 图标规范

#### 1. 图标库
- **库**: Lucide React
- **尺寸**: 统一 `h-5 w-5` (20px) 或 `h-4 w-4` (16px)
- **颜色**: 继承文本颜色或使用 `currentColor`

#### 2. 图标使用
```typescript
// 标准用法
<FileText className="h-5 w-5" />
<RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />

// 标题图标
<CardTitle className="flex items-center gap-2">
  <Icon className="h-5 w-5" />
  标题
</CardTitle>
```

#### 3. 动画图标
- **加载状态**: `Loader2` + `animate-spin`
- **刷新状态**: `RefreshCw` + 条件动画
- **成功状态**: `CheckCircle`
- **错误状态**: `XCircle`

### 滚动区域规范

#### 1. ScrollArea 组件
```typescript
<ScrollArea className="h-96 w-full border rounded-md">
  <div className="p-4 space-y-2 font-mono text-xs">
    {/* 内容 */}
  </div>
</ScrollArea>
```

**设计规范**:
- 固定高度: `h-96` (384px)
- 边框: `border rounded-md`
- 内边距: `p-4`
- 字体: `font-mono text-xs` (等宽字体)
- 间距: `space-y-2`

## 📋 开发规范

### TypeScript 规范

#### 1. 类型定义
```typescript
// 接口定义
interface UserInfo {
  rt: string;
  user_id: string;
  email: string;
  client_uuid: string;
}

// 类型别名
type LogLevel = 'ERROR' | 'WARN' | 'INFO' | 'DEBUG';

// 常量断言
const LOG_LEVELS = [
  { value: 'ALL', label: '全部' },
  { value: 'ERROR', label: '错误' },
  // ...
] as const;
```

#### 2. 函数定义
```typescript
// 异步函数
async function fetchLogs(date: string, lines: number, level?: string): Promise<LogsResponse> {
  // 实现
}

// 工具函数
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
```

#### 3. 错误处理
```typescript
// 错误类型
class LogError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'LogError';
  }
}

// 错误处理
try {
  // 操作
} catch (error) {
  if (error instanceof LogError) {
    // 处理特定错误
  } else {
    // 处理通用错误
  }
}
```

### React 规范

#### 1. 组件定义
```typescript
// 函数组件
export function LogsViewer() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // 实现
}
```

#### 2. Hooks 使用
- **状态管理**: 使用 `useState` 进行本地状态管理
- **副作用**: 使用 `useEffect` 处理副作用
- **自定义 Hooks**: 放在 `src/hooks/` 目录
- **依赖数组**: 正确指定依赖，避免无限循环

#### 3. 事件处理
```typescript
// 标准事件处理
const handleLogin = async () => {
  if (!code.trim()) {
    toast.error('请输入授权代码');
    return;
  }

  setIsLoading(true);
  try {
    // API 调用
  } catch (error) {
    // 错误处理
  } finally {
    setIsLoading(false);
  }
};
```

### API 开发规范

#### 1. 路由结构
```typescript
// API 路由文件: src/app/api/[endpoint]/route.ts
export async function GET(request: NextRequest) {
  // 实现
}

export async function POST(request: NextRequest) {
  // 实现
}
```

#### 2. 错误处理
```typescript
// 标准错误响应
return NextResponse.json(
  { error: "错误信息" },
  { status: 400 }
);

// 404 处理
if (!fileExists) {
  return NextResponse.json(
    { error: "Log file not found for the specified date" },
    { status: 404 }
  );
}
```

#### 3. 日志记录
```typescript
// 在 API 中使用日志
const logger = createLogger('API名称');
logger.info('操作描述', { 关键数据 });
logger.error('错误信息', { 错误详情 });
```

#### 4. 查询参数处理
```typescript
// 查询参数处理
const { searchParams } = new URL(request.url);
const date = searchParams.get('date');
const lines = searchParams.get('lines');
const level = searchParams.get('level');
```

### 样式规范

#### 1. Tailwind CSS 使用
```typescript
// 使用 CSS 变量
<div className="bg-card text-card-foreground">

// 使用工具类
<div className="flex flex-wrap gap-4 items-center">

// 条件样式
<div className={isLoading ? 'animate-spin' : ''}>
```

#### 2. 响应式设计
```typescript
// 响应式类
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">

// 响应式显示
<div className="hidden md:block">
```

#### 3. 状态样式
```typescript
// 加载状态
<RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />

// 错误状态
<div className="border-red-200 bg-red-50">

// 成功状态
<div className="border-green-200 bg-green-50">
```

## 🔧 开发工作流

### 1. 开发环境
```bash
# 启动开发服务器
npm run dev

# 代码检查
npm run lint

# 数据库操作
npm run db:push
npm run db:generate
npm run db:migrate
npm run db:reset
```

#### 开发服务器特性
- **热重载**: 使用 nodemon 监控文件变化
- **日志输出**: 同时输出到控制台和 dev.log 文件
- **错误处理**: 详细的错误信息和堆栈跟踪

### 2. 开发规范
- **前端优先**: 先实现前端界面，再开发后端 API
- **API 设计**: 使用 RESTful 风格，返回 JSON 格式数据
- **错误处理**: 统一的错误处理机制
- **日志记录**: 关键操作必须记录日志
- **用户体验**: 提供友好的错误提示和加载状态

### 3. 代码质量
- **ESLint**: 使用项目配置进行代码检查
- **TypeScript**: 严格类型检查，`noImplicitAny: false`
- **组件复用**: 优先使用 shadcn/ui 组件
- **代码格式**: 统一的代码风格

### 4. 测试规范
- **API 测试**: 使用 curl 或 fetch 进行 API 测试
- **UI 测试**: 验证用户交互和显示效果
- **错误场景**: 测试边界情况和错误处理

## 📦 组件库使用

### shadcn/ui 组件

#### 1. 基础组件
```typescript
// 导入组件
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
```

#### 2. 表单组件
```typescript
// 表单相关
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
```

#### 3. 布局组件
```typescript
// 布局相关
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
```

#### 4. 通知组件
```typescript
// 通知相关
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
```

### 自定义组件

#### 1. 组件位置
- 业务组件: `src/components/`
- 页面特定组件: 与页面文件同级

#### 2. 组件结构
```typescript
// 标准组件结构
interface ComponentProps {
  // 属性定义
}

export function ComponentName({ props }: ComponentProps) {
  // 状态和逻辑
  
  return (
    // JSX
  );
}
```

#### 3. 组件命名
- 使用 PascalCase: `LogsViewer`, `LogsManager`
- 文件名与组件名一致
- 测试文件: `组件名.test.ts`

## 🚀 部署规范

### 1. 环境配置
- **开发环境**: 使用 nodemon 进行热重载
- **生产环境**: 使用 tsx 直接运行
- **容器化**: 支持 Kubernetes 部署

### 2. 日志管理
- **开发日志**: 输出到控制台和文件
- **生产日志**: 文件记录，按日期分割
- **自动清理**: 7天保留期，10MB 文件大小限制

### 3. 数据库
- **迁移**: 使用 Prisma 迁移
- **种子数据**: 如需要，创建种子文件
- **备份**: 定期备份数据库文件

## 📝 注意事项

### 1. 禁止事项
- **颜色限制**: 禁止使用 indigo 或蓝色系颜色（除非明确要求）
- **组件创建**: 优先使用现有 shadcn/ui 组件，避免重复造轮子
- **直接样式**: 避免使用内联样式，使用 Tailwind 类
- **硬编码**: 避免硬编码值，使用常量或配置
- **循环依赖**: 避免模块间循环依赖，使用 `simple-logger.ts` 解决

### 2. 推荐做法
- **类型安全**: 充分利用 TypeScript 类型系统
- **组件复用**: 最大化组件复用性
- **性能优化**: 注意性能，避免不必要的重渲染
- **用户体验**: 提供良好的用户反馈和错误提示
- **代码组织**: 按功能模块组织代码，保持结构清晰

### 3. 特殊要求
- **AI SDK**: z-ai-web-dev-sdk 只能在后端使用
- **实时通信**: 使用 Socket.IO 进行实时功能
- **国际化**: 如需要，使用 next-intl
- **日志管理**: 使用统一的日志系统，避免直接 console.log

### 4. 错误处理最佳实践
- **404 处理**: 友好的用户提示，不显示技术错误
- **网络错误**: 显示重试按钮和错误描述
- **加载状态**: 显示加载动画和进度提示
- **表单验证**: 实时验证和错误提示

## 🎯 特色功能

### 1. 日志管理系统
- **自动轮换**: 文件大小超过 10MB 时自动归档
- **自动清理**: 超过 7 天的日志文件自动删除
- **归档机制**: 保留历史日志，支持查询
- **统计信息**: 文件数量、大小、时间分布等

### 2. 友好的错误提示
- **404 处理**: 选择无日志日期时显示友好提示
- **网络错误**: 显示重试选项
- **表单错误**: 实时验证和提示

### 3. 响应式设计
- **移动端优化**: 完全支持移动设备
- **深色模式**: 原生支持深色主题
- **无障碍**: 支持键盘导航和屏幕阅读器

---

**最后更新**: 2025-09-17
**文档版本**: 2.0.0

本文档应作为 AI Agent 开发时的主要参考，确保所有开发工作符合项目既定规范。