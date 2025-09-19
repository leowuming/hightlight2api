// 环境感知的Logger - 根据运行环境自动选择合适的日志输出方式

export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG'
}

// 检测当前运行环境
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

// 环境感知的Logger类
export class EnvAwareLogger {
  private context: string;
  private environment: string;
  private useFileSystem: boolean;

  constructor(context: string) {
    this.context = context;
    this.environment = getEnvironment();
    
    // 在函数计算和Serverless环境中不使用文件系统
    this.useFileSystem = this.environment === 'development' || this.environment === 'production';
  }

  private formatMessage(level: LogLevel, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const dataStr = data ? ` | Data: ${JSON.stringify(data)}` : '';
    return `[${timestamp}] [${level}] [${this.context}] ${message}${dataStr}`;
  }

  private writeToFile(level: LogLevel, formattedMessage: string): void {
    if (!this.useFileSystem) {
      return; // 在受限环境中不写入文件
    }

    try {
      // 动态导入fs，避免在函数计算环境中加载
      let fs: any, path: any;
      
      // 使用动态import()语法
      import('fs').then(fsModule => {
        fs = fsModule;
        return import('path');
      }).then(pathModule => {
        path = pathModule;
        
        const logsDir = path.join(process.cwd(), 'logs');
        if (!fs.existsSync(logsDir)) {
          fs.mkdirSync(logsDir, { recursive: true });
        }

        const today = new Date().toISOString().split('T')[0];
        const logFile = path.join(logsDir, `${today}.log`);
        
        fs.appendFile(logFile, formattedMessage + '\n', (err: any) => {
          if (err) {
            console.error('Failed to write to log file:', err);
          }
        });
      }).catch((error) => {
        console.debug('Failed to import fs/path modules:', error);
      });
    } catch (error) {
      // 如果文件系统操作失败，静默处理
      console.debug('File system logging failed:', error);
    }
  }

  error(message: string, data?: any): void {
    const formattedMessage = this.formatMessage(LogLevel.ERROR, message, data);
    console.error(formattedMessage);
    this.writeToFile(LogLevel.ERROR, formattedMessage);
  }

  warn(message: string, data?: any): void {
    const formattedMessage = this.formatMessage(LogLevel.WARN, message, data);
    console.warn(formattedMessage);
    this.writeToFile(LogLevel.WARN, formattedMessage);
  }

  info(message: string, data?: any): void {
    const formattedMessage = this.formatMessage(LogLevel.INFO, message, data);
    console.log(formattedMessage);
    this.writeToFile(LogLevel.INFO, formattedMessage);
  }

  debug(message: string, data?: any): void {
    const formattedMessage = this.formatMessage(LogLevel.DEBUG, message, data);
    console.debug(formattedMessage);
    this.writeToFile(LogLevel.DEBUG, formattedMessage);
  }

  // 获取当前环境信息
  getEnvironmentInfo(): object {
    return {
      context: this.context,
      environment: this.environment,
      useFileSystem: this.useFileSystem,
      nodeEnv: process.env.NODE_ENV,
      platform: process.platform,
      arch: process.arch
    };
  }
}

// 创建不同模块的logger
export const createEnvAwareLogger = (context: string): EnvAwareLogger => {
  return new EnvAwareLogger(context);
};

// 默认logger
export const defaultLogger = new EnvAwareLogger('APP');

// 向后兼容的createLogger函数（如果需要）
export const createLogger = createEnvAwareLogger;