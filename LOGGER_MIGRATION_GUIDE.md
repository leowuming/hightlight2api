# Logger 迁移指南

## 问题背景

原有的 `logger.ts` 模块使用了 Node.js 的 `fs` 模块来写入日志文件，在阿里云函数计算环境中无法正常工作，因为：

1. 函数计算环境的文件系统可能是只读的
2. 没有足够的权限创建/写入日志文件
3. 导致使用 logger 的 API 端点返回 500 错误

## 解决方案

### 1. 立即解决方案（已完成）

已将所有 API 端点中的 `createLogger` 导入移除，改用简单的 `console.log`：

#### 已修复的端点：
- `/api/login` ✅
- `/api/v1/models` ✅ 
- `/api/v1/chat/completions` ✅
- `/api/health` ✅

#### 修复方法：
```typescript
// 原代码
import { createLogger } from '@/lib/logger';
const logger = createLogger('MyAPI');

logger.info('Message', { data });

// 修复后
console.log("Message", { data });
console.error("Error", error);
```

### 2. 长期解决方案：环境感知 Logger

已创建新的 `env-aware-logger.ts` 模块，能够根据运行环境自动选择合适的日志输出方式。

#### 特性：
- ✅ 自动检测运行环境（development/production/serverless/function-compute）
- ✅ 在受限环境中只使用 console 输出
- ✅ 在正常环境中同时使用 console 和文件系统
- ✅ 向后兼容原有 API
- ✅ 提供环境信息查询功能

#### 使用方法：
```typescript
// 导入新的环境感知 logger
import { createEnvAwareLogger } from '@/lib/env-aware-logger';

// 创建 logger（与原有 API 兼容）
const logger = createEnvAwareLogger('MyAPI');

// 使用方法与原来完全相同
logger.info('Message', { data });
logger.error('Error', error);
logger.warn('Warning', { details });
logger.debug('Debug info', { detailed: true });

// 获取环境信息
const envInfo = logger.getEnvironmentInfo();
```

#### 环境检测逻辑：
```typescript
function getEnvironment(): 'development' | 'production' | 'serverless' | 'function-compute' {
  // 检查是否是函数计算环境
  if (process.env.FC_FUNCTION_NAME || process.env.FC_ACCOUNT_ID) {
    return 'function-compute';
  }
  
  // 检查是否是Serverless环境
  if (process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT) {
    return 'serverless';
  }
  
  // 检查Node环境
  if (process.env.NODE_ENV === 'production') {
    return 'production';
  }
  
  return 'development';
}
```

## 迁移步骤

### 步骤 1：测试新 Logger

访问测试端点验证新 logger 的工作状态：
```
GET /api/test-env-logger
```

### 步骤 2：逐步迁移

对于每个需要恢复日志功能的 API 端点：

1. **替换导入语句**：
   ```typescript
   // 从
   import { createLogger } from '@/lib/logger';
   
   // 改为
   import { createEnvAwareLogger } from '@/lib/env-aware-logger';
   ```

2. **使用新的 logger 创建函数**：
   ```typescript
   // 从
   const logger = createLogger('MyAPI');
   
   // 改为
   const logger = createEnvAwareLogger('MyAPI');
   ```

3. **保持其他代码不变** - 新的 logger API 与原版完全兼容

### 步骤 3：验证功能

对于每个迁移的端点，验证：
- ✅ 在开发环境中正常写入日志文件
- ✅ 在函数计算环境中正常输出到 console
- ✅ 不再返回 500 错误
- ✅ 日志格式正确

### 步骤 4：清理旧代码

所有端点迁移完成后：
1. 删除旧的 `logger.ts` 文件
2. 删除简单的 console.log 替代代码
3. 更新导入引用

## 测试检查清单

### 基础功能测试
- [ ] `/api/test-env-logger` 返回正确的环境信息
- [ ] 新 logger 在不同环境中正常工作
- [ ] 日志级别输出正确

### API 端点测试
- [ ] `/api/login` 正常工作，有日志输出
- [ ] `/api/v1/models` 正常工作，有日志输出
- [ ] `/api/v1/chat/completions` 正常工作，有日志输出
- [ ] `/api/health` 正常工作，有日志输出

### 环境兼容性测试
- [ ] 开发环境：日志同时输出到 console 和文件
- [ ] 函数计算环境：日志只输出到 console，不报错
- [ ] 生产环境：根据配置选择合适的输出方式

## 注意事项

1. **向后兼容**：新的 logger API 与原版完全兼容，不需要修改业务逻辑代码
2. **性能影响**：在受限环境中，文件系统操作会被跳过，不会影响性能
3. **错误处理**：文件系统操作失败时不会抛出异常，只会在 console 中输出 debug 信息
4. **动态导入**：文件系统相关模块使用动态导入，避免在不支持的环境中加载

## 部署建议

1. **分阶段部署**：
   - 第一阶段：部署修复后的简单 console.log 版本（已完成）
   - 第二阶段：部署新的环境感知 logger
   - 第三阶段：逐步迁移各个端点

2. **监控验证**：
   - 部署后监控各个端点的响应状态
   - 检查函数计算平台的日志输出
   - 确认不再有 500 错误

3. **回滚准备**：
   - 保留简单 console.log 版本作为回滚选项
   - 确保可以快速切换回无文件系统依赖的版本