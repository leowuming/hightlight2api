import fs from 'fs';
import path from 'path';
import { SimpleLogger } from './simple-logger';

const logger = new SimpleLogger('LogManager');

// 日志管理配置
export const LOG_CONFIG = {
  // 保留天数
  RETENTION_DAYS: 7,
  // 单个日志文件大小限制 (MB)
  MAX_FILE_SIZE_MB: 10,
  // 归档目录
  ARCHIVE_DIR: 'archive',
  // 日志目录
  LOGS_DIR: 'logs',
  // 文件大小检查间隔 (毫秒)
  SIZE_CHECK_INTERVAL: 60000, // 1分钟
  // 清理检查间隔 (毫秒)
  CLEANUP_INTERVAL: 3600000, // 1小时
} as const;

export interface LogFileInfo {
  path: string;
  name: string;
  size: number;
  createdAt: Date;
  modifiedAt: Date;
  isArchive: boolean;
}

export class LogManager {
  private static instance: LogManager;
  private sizeCheckTimer: NodeJS.Timeout | null = null;
  private cleanupTimer: NodeJS.Timeout | null = null;

  private constructor() {
    this.initializeDirectories();
    this.startBackgroundTasks();
  }

  public static getInstance(): LogManager {
    if (!LogManager.instance) {
      LogManager.instance = new LogManager();
    }
    return LogManager.instance;
  }

  /**
   * 初始化目录结构
   */
  private initializeDirectories(): void {
    const logsDir = path.join(process.cwd(), LOG_CONFIG.LOGS_DIR);
    const archiveDir = path.join(logsDir, LOG_CONFIG.ARCHIVE_DIR);

    // 确保日志目录存在
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
      logger.info('Created logs directory', { path: logsDir });
    }

    // 确保归档目录存在
    if (!fs.existsSync(archiveDir)) {
      fs.mkdirSync(archiveDir, { recursive: true });
      logger.info('Created archive directory', { path: archiveDir });
    }
  }

  /**
   * 启动后台任务
   */
  private startBackgroundTasks(): void {
    // 启动文件大小检查任务
    this.sizeCheckTimer = setInterval(() => {
      this.checkAndRotateLargeFiles();
    }, LOG_CONFIG.SIZE_CHECK_INTERVAL);

    // 启动清理任务
    this.cleanupTimer = setInterval(() => {
      this.cleanupOldLogs();
    }, LOG_CONFIG.CLEANUP_INTERVAL);

    logger.info('Started background log management tasks');
  }

  /**
   * 检查并轮换大文件
   */
  private async checkAndRotateLargeFiles(): Promise<void> {
    try {
      const logFiles = this.getLogFiles(false);
      const maxSizeBytes = LOG_CONFIG.MAX_FILE_SIZE_MB * 1024 * 1024;

      for (const file of logFiles) {
        if (file.size > maxSizeBytes) {
          await this.rotateFile(file);
        }
      }
    } catch (error) {
      logger.error('Error in file size check', { error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  /**
   * 清理旧日志
   */
  private async cleanupOldLogs(): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - LOG_CONFIG.RETENTION_DAYS);

      const allFiles = this.getAllLogFiles();
      const filesToDelete = allFiles.filter(file => file.createdAt < cutoffDate);

      for (const file of filesToDelete) {
        await this.deleteFile(file);
      }

      if (filesToDelete.length > 0) {
        logger.info('Cleaned up old log files', { 
          count: filesToDelete.length,
          cutoffDate: cutoffDate.toISOString()
        });
      }
    } catch (error) {
      logger.error('Error in log cleanup', { error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  /**
   * 获取日志文件列表
   */
  public getLogFiles(includeArchives: boolean = true): LogFileInfo[] {
    const logsDir = path.join(process.cwd(), LOG_CONFIG.LOGS_DIR);
    const files: LogFileInfo[] = [];

    try {
      // 获取主日志文件
      const mainFiles = fs.readdirSync(logsDir);
      for (const fileName of mainFiles) {
        const filePath = path.join(logsDir, fileName);
        const stats = fs.statSync(filePath);

        if (stats.isFile() && fileName.endsWith('.log')) {
          files.push({
            path: filePath,
            name: fileName,
            size: stats.size,
            createdAt: stats.birthtime,
            modifiedAt: stats.mtime,
            isArchive: false
          });
        }
      }

      // 获取归档文件
      if (includeArchives) {
        const archiveDir = path.join(logsDir, LOG_CONFIG.ARCHIVE_DIR);
        if (fs.existsSync(archiveDir)) {
          const archiveFiles = fs.readdirSync(archiveDir);
          for (const fileName of archiveFiles) {
            const filePath = path.join(archiveDir, fileName);
            const stats = fs.statSync(filePath);

            if (stats.isFile() && fileName.endsWith('.log')) {
              files.push({
                path: filePath,
                name: fileName,
                size: stats.size,
                createdAt: stats.birthtime,
                modifiedAt: stats.mtime,
                isArchive: true
              });
            }
          }
        }
      }
    } catch (error) {
      logger.error('Error reading log files', { error: error instanceof Error ? error.message : 'Unknown error' });
    }

    return files.sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());
  }

  /**
   * 获取所有日志文件（包括归档）
   */
  public getAllLogFiles(): LogFileInfo[] {
    return this.getLogFiles(true);
  }

  /**
   * 获取指定日期的日志文件
   */
  public getLogFileByDate(date: string): LogFileInfo | null {
    const logsDir = path.join(process.cwd(), LOG_CONFIG.LOGS_DIR);
    const fileName = `${date}.log`;
    const filePath = path.join(logsDir, fileName);

    try {
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        return {
          path: filePath,
          name: fileName,
          size: stats.size,
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime,
          isArchive: false
        };
      }
    } catch (error) {
      logger.error('Error getting log file by date', { date, error: error instanceof Error ? error.message : 'Unknown error' });
    }

    return null;
  }

  /**
   * 轮换文件（归档大文件）
   */
  private async rotateFile(fileInfo: LogFileInfo): Promise<void> {
    try {
      const archiveDir = path.join(process.cwd(), LOG_CONFIG.LOGS_DIR, LOG_CONFIG.ARCHIVE_DIR);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const archiveFileName = `${fileInfo.name.replace('.log', '')}_${timestamp}.log`;
      const archivePath = path.join(archiveDir, archiveFileName);

      // 移动文件到归档目录
      fs.renameSync(fileInfo.path, archivePath);

      logger.info('Rotated log file to archive', { 
        originalPath: fileInfo.path,
        archivePath: archivePath,
        originalSize: fileInfo.size
      });
    } catch (error) {
      logger.error('Error rotating log file', { 
        path: fileInfo.path,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * 删除文件
   */
  private async deleteFile(fileInfo: LogFileInfo): Promise<void> {
    try {
      fs.unlinkSync(fileInfo.path);
      logger.info('Deleted log file', { path: fileInfo.path, size: fileInfo.size });
    } catch (error) {
      logger.error('Error deleting log file', { 
        path: fileInfo.path,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * 获取日志统计信息
   */
  public getLogStats(): {
    totalFiles: number;
    totalSize: number;
    activeFiles: number;
    archiveFiles: number;
    oldestFile: Date | null;
    newestFile: Date | null;
  } {
    const files = this.getAllLogFiles();
    
    if (files.length === 0) {
      return {
        totalFiles: 0,
        totalSize: 0,
        activeFiles: 0,
        archiveFiles: 0,
        oldestFile: null,
        newestFile: null
      };
    }

    const activeFiles = files.filter(f => !f.isArchive);
    const archiveFiles = files.filter(f => f.isArchive);
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    const sortedByDate = files.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    return {
      totalFiles: files.length,
      totalSize,
      activeFiles: activeFiles.length,
      archiveFiles: archiveFiles.length,
      oldestFile: sortedByDate[0]?.createdAt || null,
      newestFile: sortedByDate[sortedByDate.length - 1]?.createdAt || null
    };
  }

  /**
   * 手动触发清理
   */
  public async triggerCleanup(): Promise<{ deletedFiles: number; freedSpace: number }> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - LOG_CONFIG.RETENTION_DAYS);

      const allFiles = this.getAllLogFiles();
      const filesToDelete = allFiles.filter(file => file.createdAt < cutoffDate);

      let totalFreedSpace = 0;
      for (const file of filesToDelete) {
        totalFreedSpace += file.size;
        await this.deleteFile(file);
      }

      logger.info('Manual cleanup triggered', { 
        deletedFiles: filesToDelete.length,
        freedSpace: totalFreedSpace,
        cutoffDate: cutoffDate.toISOString()
      });

      return {
        deletedFiles: filesToDelete.length,
        freedSpace: totalFreedSpace
      };
    } catch (error) {
      logger.error('Error in manual cleanup', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  /**
   * 手动触发文件轮换
   */
  public async triggerRotation(): Promise<{ rotatedFiles: number }> {
    try {
      const logFiles = this.getLogFiles(false);
      const maxSizeBytes = LOG_CONFIG.MAX_FILE_SIZE_MB * 1024 * 1024;
      const largeFiles = logFiles.filter(file => file.size > maxSizeBytes);

      for (const file of largeFiles) {
        await this.rotateFile(file);
      }

      logger.info('Manual rotation triggered', { 
        rotatedFiles: largeFiles.length,
        threshold: `${LOG_CONFIG.MAX_FILE_SIZE_MB}MB`
      });

      return {
        rotatedFiles: largeFiles.length
      };
    } catch (error) {
      logger.error('Error in manual rotation', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  /**
   * 停止后台任务
   */
  public stop(): void {
    if (this.sizeCheckTimer) {
      clearInterval(this.sizeCheckTimer);
      this.sizeCheckTimer = null;
    }
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    logger.info('Stopped log management background tasks');
  }
}

// 导出单例实例
export const logManager = LogManager.getInstance();