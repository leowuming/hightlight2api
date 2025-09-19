'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  Settings, 
  Trash2, 
  Archive, 
  RefreshCw, 
  HardDrive, 
  Calendar,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';
import { toast } from 'sonner';

interface LogFile {
  name: string;
  size: number;
  sizeMB: string;
  createdAt: string;
  modifiedAt: string;
  isArchive: boolean;
}

interface LogStats {
  totalFiles: number;
  totalSize: number;
  totalSizeMB: string;
  activeFiles: number;
  archiveFiles: number;
  oldestFile: string | null;
  newestFile: string | null;
  config: {
    retentionDays: number;
    maxFileSizeMB: number;
    hasAutoCleanup: boolean;
    hasArchive: boolean;
  };
}

export function LogsManager() {
  const [stats, setStats] = useState<LogStats | null>(null);
  const [files, setFiles] = useState<LogFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/logs/manage?action=stats');
      if (!response.ok) {
        throw new Error('Failed to fetch log stats');
      }
      const data = await response.json();
      setStats(data.data);
    } catch (error) {
      toast.error('Failed to fetch log statistics');
    }
  };

  const fetchFiles = async () => {
    try {
      const response = await fetch('/api/logs/manage?action=files');
      if (!response.ok) {
        throw new Error('Failed to fetch log files');
      }
      const data = await response.json();
      setFiles(data.data);
    } catch (error) {
      toast.error('Failed to fetch log files');
    }
  };

  const handleCleanup = async () => {
    if (!confirm('确定要清理超过保留期限的日志文件吗？此操作不可恢复。')) {
      return;
    }

    setIsActionLoading(true);
    try {
      const response = await fetch('/api/logs/manage?action=cleanup', {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error('Failed to cleanup logs');
      }
      
      const data = await response.json();
      toast.success(data.message);
      
      // 刷新数据
      await fetchStats();
      await fetchFiles();
    } catch (error) {
      toast.error('Failed to cleanup logs');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleRotate = async () => {
    setIsActionLoading(true);
    try {
      const response = await fetch('/api/logs/manage?action=rotate', {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error('Failed to rotate logs');
      }
      
      const data = await response.json();
      toast.success(data.message);
      
      // 刷新数据
      await fetchStats();
      await fetchFiles();
    } catch (error) {
      toast.error('Failed to rotate logs');
    } finally {
      setIsActionLoading(false);
    }
  };

  const refreshData = async () => {
    setIsLoading(true);
    try {
      await Promise.all([fetchStats(), fetchFiles()]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN');
  };

  return (
    <div className="space-y-6">
      {/* 统计信息卡片 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总文件数</CardTitle>
              <HardDrive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalFiles}</div>
              <p className="text-xs text-muted-foreground">
                活跃: {stats.activeFiles}, 归档: {stats.archiveFiles}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总大小</CardTitle>
              <HardDrive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalSizeMB} MB</div>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(stats.totalSize)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">保留期限</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.config.retentionDays} 天</div>
              <p className="text-xs text-muted-foreground">
                自动清理: {stats.config.hasAutoCleanup ? '✓' : '✗'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">文件大小限制</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.config.maxFileSizeMB} MB</div>
              <p className="text-xs text-muted-foreground">
                归档: {stats.config.hasArchive ? '✓' : '✗'}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 配置状态提示 */}
      <Alert>
        <CheckCircle className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-1">
            <p><strong>日志管理功能已启用：</strong></p>
            <ul className="list-disc list-inside text-sm space-y-1">
              <li>自动删除：超过7天的日志文件将自动清理</li>
              <li>大小限制：单个日志文件超过10MB时自动归档</li>
              <li>归档机制：大文件自动移动到archive目录</li>
              <li>兼容性：完全兼容现有【系统日志】查询功能</li>
            </ul>
          </div>
        </AlertDescription>
      </Alert>

      {/* 操作按钮 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            日志管理操作
          </CardTitle>
          <CardDescription>
            管理日志文件，执行清理和归档操作
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button
              onClick={handleCleanup}
              disabled={isActionLoading}
              variant="destructive"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              清理过期日志
            </Button>
            
            <Button
              onClick={handleRotate}
              disabled={isActionLoading}
              variant="outline"
            >
              <Archive className="h-4 w-4 mr-2" />
              轮换大文件
            </Button>
            
            <Button
              onClick={refreshData}
              disabled={isLoading}
              variant="outline"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              刷新数据
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 日志文件列表 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            日志文件列表
          </CardTitle>
          <CardDescription>
            查看所有日志文件的详细信息
          </CardDescription>
        </CardHeader>
        <CardContent>
          {files.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>文件名</TableHead>
                    <TableHead>大小</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead>修改时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {files.map((file, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{file.name}</TableCell>
                      <TableCell>{file.sizeMB} MB</TableCell>
                      <TableCell>
                        <Badge variant={file.isArchive ? "secondary" : "default"}>
                          {file.isArchive ? "归档" : "活跃"}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(file.createdAt)}</TableCell>
                      <TableCell>{formatDate(file.modifiedAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              {isLoading ? '加载中...' : '暂无日志文件'}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}