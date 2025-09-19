'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FileText, RefreshCw, Download, Calendar, Filter, Archive } from 'lucide-react';
import { toast } from 'sonner';

interface LogEntry {
  timestamp: string;
  level: string;
  context: string;
  message: string;
  data?: string;
}

interface LogsResponse {
  date: string;
  lines: string[];
  totalLines: number;
}

// 日志级别常量
const LOG_LEVELS = [
  { value: 'ALL', label: '全部' },
  { value: 'ERROR', label: '错误' },
  { value: 'WARN', label: '警告' },
  { value: 'INFO', label: '信息' },
  { value: 'DEBUG', label: '调试' },
] as const;

export function LogsViewer() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [lines, setLines] = useState(100);
  const [level, setLevel] = useState<string>('ALL');
  const [includeArchive, setIncludeArchive] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(false);
  const [totalLines, setTotalLines] = useState(0);
  const [isArchive, setIsArchive] = useState<boolean>(false);

  const parseLogLine = (line: string): LogEntry | null => {
    const regex = /^\[([^\]]+)\] \[([^\]]+)\] \[([^\]]+)\] (.+)$/;
    const match = line.match(regex);
    
    if (!match) return null;
    
    const [, timestamp, level, context, message] = match;
    
    // 检查是否有数据部分
    const dataMatch = message.match(/ \| Data: (.+)$/);
    const cleanMessage = dataMatch ? message.replace(/ \| Data: (.+)$/, '') : message;
    const data = dataMatch ? dataMatch[1] : undefined;
    
    return {
      timestamp,
      level,
      context,
      message: cleanMessage,
      data
    };
  };

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      // 构建查询参数
      const params = new URLSearchParams({
        date: date,
        lines: lines.toString(),
      });
      
      if (level && level !== 'ALL') {
        params.append('level', level);
      }
      
      if (includeArchive) {
        params.append('includeArchive', 'true');
      }
      
      const response = await fetch(`/api/logs?${params.toString()}`);
      
      if (response.status === 404) {
        // 处理日志文件不存在的情况
        setLogs([]);
        setTotalLines(0);
        setIsArchive(false);
        return;
      }
      
      if (!response.ok) {
        throw new Error('Failed to fetch logs');
      }
      
      const data: LogsResponse & { isArchive?: boolean } = await response.json();
      const parsedLogs = data.lines
        .map(parseLogLine)
        .filter((log): log is LogEntry => log !== null);
      
      setLogs(parsedLogs);
      setTotalLines(data.totalLines);
      setIsArchive(data.isArchive || false);
    } catch (error) {
      toast.error('Failed to fetch logs');
    } finally {
      setIsLoading(false);
    }
  };

  const exportLogs = () => {
    const logText = logs.map(log => 
      `[${log.timestamp}] [${log.level}] [${log.context}] ${log.message}${log.data ? ` | Data: ${log.data}` : ''}`
    ).join('\n');
    
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-${date}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success('Logs exported successfully');
  };

  useEffect(() => {
    fetchLogs();
  }, [date, lines, level, includeArchive]);

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'ERROR': return 'text-red-600 bg-red-50 border-red-200';
      case 'WARN': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'INFO': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'DEBUG': return 'text-gray-600 bg-gray-50 border-gray-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          系统日志查看器
        </CardTitle>
        <CardDescription>
          查看系统运行日志，帮助定位问题
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 控制面板 */}
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-auto"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="日志级别" />
              </SelectTrigger>
              <SelectContent>
                {LOG_LEVELS.map((logLevel) => (
                  <SelectItem key={logLevel.value} value={logLevel.value}>
                    {logLevel.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center gap-2">
            <Archive className="h-4 w-4" />
            <Select value={includeArchive ? 'true' : 'false'} onValueChange={(value) => setIncludeArchive(value === 'true')}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="文件类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="false">仅活跃</SelectItem>
                <SelectItem value="true">包含归档</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">行数:</label>
            <Input
              type="number"
              min="10"
              max="1000"
              value={lines}
              onChange={(e) => setLines(parseInt(e.target.value) || 100)}
              className="w-20"
            />
          </div>
          
          <Button
            onClick={fetchLogs}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            刷新
          </Button>
          
          <Button
            onClick={exportLogs}
            variant="outline"
            size="sm"
          >
            <Download className="h-4 w-4 mr-2" />
            导出
          </Button>
          
          <Badge variant="secondary">
            总计: {totalLines} 行
          </Badge>
          
          {level !== 'ALL' && (
            <Badge variant="outline">
              级别: {LOG_LEVELS.find(l => l.value === level)?.label}
            </Badge>
          )}
          
          {isArchive && (
            <Badge variant="outline" className="text-amber-600 border-amber-200">
              <Archive className="h-3 w-3 mr-1" />
              归档文件
            </Badge>
          )}
        </div>

        {/* 日志内容 */}
        <ScrollArea className="h-96 w-full border rounded-md">
          <div className="p-4 space-y-2 font-mono text-xs">
            {logs.length > 0 ? (
              logs.map((log, index) => (
                <div
                  key={index}
                  className={`p-2 rounded border-l-2 ${getLevelColor(log.level)}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">{log.timestamp}</span>
                    <Badge variant="outline" className="text-xs">
                      {log.level}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {log.context}
                    </Badge>
                  </div>
                  <div className="text-gray-700 dark:text-gray-300">
                    {log.message}
                  </div>
                  {log.data && (
                    <div className="mt-1 p-2 bg-gray-100 dark:bg-gray-800 rounded text-xs text-gray-600 dark:text-gray-400">
                      <strong>Data:</strong> {log.data}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                {isLoading ? '加载中...' : (
                  <div className="space-y-2">
                    <div>📭 暂无日志数据</div>
                    <div className="text-sm text-gray-400">
                      {date} 日期没有找到日志文件
                    </div>
                    <div className="text-xs text-gray-400">
                      请尝试选择其他日期或检查日志级别过滤条件
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}