import fs from 'fs';
import path from 'path';

// 确保日志目录存在
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// 日志级别
export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG'
}

// 日志工具类
export class Logger {
  private context: string;

  constructor(context: string) {
    this.context = context;
  }

  private formatMessage(level: LogLevel, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const dataStr = data ? ` | Data: ${JSON.stringify(data)}` : '';
    return `[${timestamp}] [${level}] [${this.context}] ${message}${dataStr}`;
  }

  private writeToFile(level: LogLevel, formattedMessage: string) {
    const today = new Date().toISOString().split('T')[0];
    const logFile = path.join(logsDir, `${today}.log`);
    
    // 检查文件大小，如果超过限制则触发轮换
    try {
      if (fs.existsSync(logFile)) {
        const stats = fs.statSync(logFile);
        const maxSizeBytes = 10 * 1024 * 1024; // 10MB
        
        if (stats.size > maxSizeBytes) {
          // 简单的日志轮换：移动到归档目录
          const archiveDir = path.join(logsDir, 'archive');
          if (!fs.existsSync(archiveDir)) {
            fs.mkdirSync(archiveDir, { recursive: true });
          }
          
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const archiveFileName = `${today}_${timestamp}.log`;
          const archivePath = path.join(archiveDir, archiveFileName);
          
          fs.renameSync(logFile, archivePath);
          console.log(`Log file rotated to archive: ${archivePath}`);
        }
      }
    } catch (error) {
      console.error('Error checking log file size:', error);
    }
    
    fs.appendFile(logFile, formattedMessage + '\n', (err) => {
      if (err) {
        console.error('Failed to write to log file:', err);
      }
    });
  }

  error(message: string, data?: any) {
    const formattedMessage = this.formatMessage(LogLevel.ERROR, message, data);
    console.error(formattedMessage);
    this.writeToFile(LogLevel.ERROR, formattedMessage);
  }

  warn(message: string, data?: any) {
    const formattedMessage = this.formatMessage(LogLevel.WARN, message, data);
    console.warn(formattedMessage);
    this.writeToFile(LogLevel.WARN, formattedMessage);
  }

  info(message: string, data?: any) {
    const formattedMessage = this.formatMessage(LogLevel.INFO, message, data);
    console.log(formattedMessage);
    this.writeToFile(LogLevel.INFO, formattedMessage);
  }

  debug(message: string, data?: any) {
    const formattedMessage = this.formatMessage(LogLevel.DEBUG, message, data);
    console.debug(formattedMessage);
    this.writeToFile(LogLevel.DEBUG, formattedMessage);
  }
}

// 创建不同模块的logger
export const createLogger = (context: string): Logger => {
  return new Logger(context);
};

// 默认logger
export const logger = new Logger('APP');