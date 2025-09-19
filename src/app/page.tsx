'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Copy, ExternalLink, CheckCircle, XCircle, Loader2, Key, Bot, Shield, Zap, FileText, Download, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

interface UserInfo {
  rt: string;
  user_id: string;
  email: string;
  client_uuid: string;
}

interface Model {
  id: string;
  object: string;
  created: number;
  owned_by: string;
}

interface LogEntry {
  timestamp: string;
  level: string;
  logger: string;
  message: string;
}

interface LogStats {
  totalFiles: number;
  totalSize: number;
  oldestFile?: string;
  newestFile?: string;
}

interface LogFile {
  name: string;
  size: number;
  sizeMB: string;
  createdAt: string;
  modifiedAt: string;
  isArchive: boolean;
}

export default function Home() {
  const [apiKey, setApiKey] = useState('');
  const [code, setCode] = useState('');
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [models, setModels] = useState<Model[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  // 系统日志相关状态
  const [logEntries, setLogEntries] = useState<LogEntry[]>([]);
  const [logStats, setLogStats] = useState<LogStats | null>(null);
  const [logFiles, setLogFiles] = useState<LogFile[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [logLevel, setLogLevel] = useState<string>('ALL');
  const [logLines, setLogLines] = useState<number>(100);
  const [includeArchive, setIncludeArchive] = useState<boolean>(false);
  const [isLogsLoading, setIsLogsLoading] = useState<boolean>(false);
  const [isLogStatsLoading, setIsLogStatsLoading] = useState<boolean>(false);

  // 检测是否为生产环境（函数计算环境）
  const isProductionEnvironment = useMemo(() => {
    // 获取当前域名
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    
    // 环境判断逻辑：
    // 1. 如果是 preview 开头的域名 -> 开发环境/预发环境
    // 2. 如果是 space.z.ai 域名但不是 preview 开头 -> 生产环境
    // 3. 其他情况默认为开发环境
    
    const isPreviewEnv = hostname.startsWith('preview');
    const isSpaceZai = hostname.includes('space.z.ai');
    
    // 只有是 space.z.ai 域名但不是 preview 开头的才是生产环境
    const isProd = isSpaceZai && !isPreviewEnv;
    
    // 调试信息
    if (typeof window !== 'undefined') {
      console.log('环境检测调试信息:', {
        FC_FUNCTION_NAME: process.env.FC_FUNCTION_NAME,
        FC_ACCOUNT_ID: process.env.FC_ACCOUNT_ID,
        hostname: hostname,
        isPreviewEnv: isPreviewEnv,
        isSpaceZai: isSpaceZai,
        isProductionEnvironment: isProd,
        shouldShowLogsTab: !isProd
      });
    }
    
    return isProd;
  }, []);

  const handleLogin = async () => {
    if (!code.trim()) {
      toast.error('请输入授权代码');
      return;
    }

    setIsLoading(true);
    setLoginError(null); // 清除之前的错误
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code: code.trim() }),
      });

      if (!response.ok) {
        const error = await response.json();
        const errorMessage = error.error || '登录失败';
        setLoginError(errorMessage); // 设置错误信息
        throw new Error(errorMessage);
      }

      const userData: UserInfo = await response.json();
      setUserInfo(userData);
      
      // 生成API Key
      const generatedApiKey = btoa(JSON.stringify(userData));
      setApiKey(generatedApiKey);
      
      toast.success('登录成功！');
      
      // 自动测试API Key并加载模型
      await testApiKey(generatedApiKey);
    } catch (error) {
      // 错误信息已经在上面设置了，这里只需要显示toast
      toast.error(error instanceof Error ? error.message : '登录失败');
    } finally {
      setIsLoading(false);
    }
  };

  const testApiKey = async (keyToTest: string) => {
    if (!keyToTest.trim()) {
      setTestResult({ success: false, message: '请先输入API Key' });
      return;
    }

    setIsTesting(true);
    try {
      const response = await fetch('/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${keyToTest.trim()}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setModels(data.data);
        setTestResult({ 
          success: true, 
          message: `API Key有效，成功获取到${data.data.length}个可用模型` 
        });
        toast.success('API Key验证成功');
      } else {
        const error = await response.json();
        setTestResult({ 
          success: false, 
          message: error.error || 'API Key无效' 
        });
        toast.error('API Key验证失败');
      }
    } catch (error) {
      setTestResult({ 
        success: false, 
        message: '网络错误，请稍后重试' 
      });
      toast.error('网络错误');
    } finally {
      setIsTesting(false);
    }
  };

  const copyToClipboard = async (text: string, type: 'apiKey' | 'modelName') => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${type === 'apiKey' ? 'API Key' : '模型名称'}已复制到剪贴板`);
    } catch (error) {
      toast.error('复制失败，请手动复制');
    }
  };

  const openLoginPage = () => {
    window.open('https://chat-backend.highlightai.com/api/v1/auth/signin?screenHint=sign-in', '_blank');
  };

  // 系统日志相关函数
  const fetchLogs = async () => {
    setIsLogsLoading(true);
    try {
      const params = new URLSearchParams({
        date: selectedDate,
        lines: logLines.toString(),
        level: logLevel,
        includeArchive: includeArchive.toString()
      });
      
      const response = await fetch(`/api/logs?${params}`);
      if (response.ok) {
        const data = await response.json();
        // 解析日志行
        const parsedEntries: LogEntry[] = data.lines.map((line: string) => {
          const regex = /^\[([^\]]+)\] \[([^\]]+)\] \[([^\]]+)\] (.+)$/;
          const match = line.match(regex);
          if (match) {
            return {
              timestamp: match[1],
              level: match[2],
              logger: match[3],
              message: match[4]
            };
          }
          return {
            timestamp: '',
            level: 'UNKNOWN',
            logger: '',
            message: line
          };
        });
        setLogEntries(parsedEntries);
        toast.success('日志加载成功');
      } else {
        const error = await response.json();
        toast.error(`加载日志失败: ${error.error}`);
      }
    } catch (error) {
      toast.error('网络错误，请稍后重试');
    } finally {
      setIsLogsLoading(false);
    }
  };

  const fetchLogStats = async () => {
    setIsLogStatsLoading(true);
    try {
      const response = await fetch('/api/logs/manage?action=stats');
      if (response.ok) {
        const data = await response.json();
        setLogStats(data.data);
      } else {
        const error = await response.json();
        toast.error(`加载日志统计失败: ${error.error}`);
      }
    } catch (error) {
      toast.error('网络错误，请稍后重试');
    } finally {
      setIsLogStatsLoading(false);
    }
  };

  const fetchLogFiles = async () => {
    try {
      const response = await fetch('/api/logs/manage?action=files');
      if (response.ok) {
        const data = await response.json();
        setLogFiles(data.data);
      } else {
        const error = await response.json();
        toast.error(`加载日志文件失败: ${error.error}`);
      }
    } catch (error) {
      toast.error('网络错误，请稍后重试');
    }
  };

  const handleLogCleanup = async () => {
    if (!confirm('确定要清理过期日志文件吗？此操作不可恢复。')) {
      return;
    }
    
    try {
      const response = await fetch('/api/logs/manage?action=cleanup', {
        method: 'POST'
      });
      if (response.ok) {
        const data = await response.json();
        toast.success(data.message);
        // 重新加载统计数据和文件列表
        fetchLogStats();
        fetchLogFiles();
      } else {
        const error = await response.json();
        toast.error(`清理失败: ${error.error}`);
      }
    } catch (error) {
      toast.error('网络错误，请稍后重试');
    }
  };

  const handleLogRotate = async () => {
    try {
      const response = await fetch('/api/logs/manage?action=rotate', {
        method: 'POST'
      });
      if (response.ok) {
        const data = await response.json();
        toast.success(data.message);
        // 重新加载统计数据和文件列表
        fetchLogStats();
        fetchLogFiles();
      } else {
        const error = await response.json();
        toast.error(`轮换失败: ${error.error}`);
      }
    } catch (error) {
      toast.error('网络错误，请稍后重试');
    }
  };

  // 页面加载时获取日志统计和文件列表
  useEffect(() => {
    if (!isProductionEnvironment) {
      fetchLogStats();
      fetchLogFiles();
    }
  }, [isProductionEnvironment]);

  // 当日志参数变化时自动加载日志
  useEffect(() => {
    if (!isProductionEnvironment && selectedDate) {
      fetchLogs();
    }
  }, [selectedDate, logLevel, logLines, includeArchive, isProductionEnvironment]);

  // 按提供商分组模型
  const modelsByProvider = models.reduce((acc, model) => {
    const provider = model.owned_by || 'Unknown';
    if (!acc[provider]) acc[provider] = [];
    acc[provider].push(model);
    return acc;
  }, {} as Record<string, Model[]>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Zap className="h-12 w-12 text-blue-600" />
            <h1 className="text-5xl font-bold text-slate-900 dark:text-slate-100">
              Highlight AI API
            </h1>
          </div>
          <p className="text-xl text-slate-600 dark:text-slate-400">
            安全、可靠的AI模型代理服务
          </p>
        </div>

        <Tabs defaultValue="main" className="w-full">
          {/* 调试信息 */}
          <div className="text-center mb-4">
            <Badge variant={isProductionEnvironment ? "destructive" : "secondary"}>
              当前环境: {isProductionEnvironment ? "生产环境" : "开发环境"}
            </Badge>
            <div className="mt-2 text-xs text-slate-500">
              域名: {typeof window !== 'undefined' ? window.location.hostname : '未知'} | 
              显示日志Tab: {!isProductionEnvironment ? '是' : '否'}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              环境逻辑: preview开头=开发环境, space.z.ai非preview=生产环境
            </div>
          </div>
          
          <TabsList className={`grid w-full max-w-md mx-auto mb-8 ${isProductionEnvironment ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <TabsTrigger value="main">主要功能</TabsTrigger>
            {!isProductionEnvironment && (
              <TabsTrigger value="logs">系统日志</TabsTrigger>
            )}
          </TabsList>
          
          {isProductionEnvironment && (
            <div className="mb-6">
              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription>
                  当前为生产环境，系统日志功能已禁用以确保安全性。如需查看日志，请在开发环境中访问。
                </AlertDescription>
              </Alert>
            </div>
          )}
          
          <TabsContent value="main" className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* 1. 生成新的API Key */}
              <div className="lg:col-span-1">
                <Card className="h-full">
                  <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950">
                    <CardTitle className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                      <Key className="h-5 w-5" />
                      生成新的API Key
                    </CardTitle>
                    <CardDescription className="text-blue-600 dark:text-blue-400">
                      通过登录生成新的API密钥
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-6">
                    <div className="space-y-3">
                      <Button 
                        onClick={openLoginPage}
                        variant="outline"
                        className="w-full"
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        打开登录页面
                      </Button>
                      
                      <Alert className="border-amber-200 bg-amber-50">
                        <AlertDescription className="text-amber-800 text-sm">
                          <strong>操作步骤：</strong>
                          <ol className="list-decimal list-inside mt-2 space-y-1">
                            <li>点击上方按钮打开登录页面</li>
                            <li>完成登录后，复制浏览器地址栏中的code值</li>
                            <li>粘贴到下方输入框</li>
                          </ol>
                        </AlertDescription>
                      </Alert>
                      
                      <div className="space-y-2">
                        <Label htmlFor="codeInput">授权代码</Label>
                        <Input
                          id="codeInput"
                          placeholder="例如：01CKIO2YTC359TRVJ1QVNQP21A"
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleLogin();
                            }
                          }}
                        />
                      </div>
                      
                      <Button 
                        onClick={handleLogin}
                        disabled={isLoading || !code.trim()}
                        className="w-full bg-blue-600 hover:bg-blue-700"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            正在处理...
                          </>
                        ) : (
                          '生成API Key'
                        )}
                      </Button>
                      
                      {/* 登录错误信息显示 */}
                      {loginError && (
                        <Alert className="border-red-200 bg-red-50 mt-4">
                          <XCircle className="h-4 w-4 text-red-600" />
                          <AlertDescription className="text-red-800 text-sm">
                            {loginError}
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                    
                    {userInfo && (
                      <>
                        <Separator />
                        <div className="space-y-4">
                          <div>
                            <h4 className="font-semibold text-green-800 dark:text-green-200 mb-3">
                              登录成功
                            </h4>
                            <div className="space-y-2 mb-4">
                              <div>
                                <Label className="text-sm text-slate-600 dark:text-slate-400">用户邮箱</Label>
                                <p className="font-medium text-sm">{userInfo.email}</p>
                              </div>
                              <div>
                                <Label className="text-sm text-slate-600 dark:text-slate-400">用户ID</Label>
                                <p className="font-medium font-mono text-xs">{userInfo.user_id}</p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <Label className="font-medium text-sm">您的API Key</Label>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => copyToClipboard(apiKey, 'apiKey')}
                              >
                                <Copy className="h-3 w-3 mr-1" />
                                复制
                              </Button>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-3 rounded border font-mono text-xs break-all">
                              {apiKey}
                            </div>
                          </div>
                          
                          <Alert className="border-green-200 bg-green-50">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <AlertDescription className="text-green-800 text-sm">
                              <strong>设置完成！</strong> 现在可以使用此API Key调用OpenAI兼容接口
                            </AlertDescription>
                          </Alert>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* 2. API Key 有效性检测 */}
              <div className="lg:col-span-1">
                <Card className="h-full">
                  <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950">
                    <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-300">
                      <Shield className="h-5 w-5" />
                      API Key 有效性检测
                    </CardTitle>
                    <CardDescription className="text-green-600 dark:text-green-400">
                      验证您的API Key是否有效
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="apiKeyInput">API Key</Label>
                        <div className="flex gap-2">
                          <Input
                            id="apiKeyInput"
                            placeholder="粘贴您的API Key"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            className="flex-1"
                          />
                          <Button 
                            onClick={() => testApiKey(apiKey)}
                            disabled={isTesting}
                            variant="outline"
                            size="sm"
                          >
                            {isTesting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              '测试'
                            )}
                          </Button>
                        </div>
                      </div>
                      
                      {testResult && (
                        <Alert className={testResult.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                          <div className="flex items-center gap-2">
                            {testResult.success ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-600" />
                            )}
                            <AlertDescription className={testResult.success ? "text-green-800" : "text-red-800"}>
                              {testResult.message}
                            </AlertDescription>
                          </div>
                        </Alert>
                      )}
                      
                      <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
                        <h4 className="font-medium text-sm mb-2">使用说明</h4>
                        <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                          <li>• 粘贴您的API Key到输入框</li>
                          <li>• 点击"测试"按钮验证有效性</li>
                          <li>• 验证成功后自动显示可用模型</li>
                          <li>• 支持OpenAI兼容接口调用</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* 3. 支持的模型 */}
              <div className="lg:col-span-1">
                <Card className="h-full">
                  <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950">
                    <CardTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-300">
                      <Bot className="h-5 w-5" />
                      支持的模型
                    </CardTitle>
                    <CardDescription className="text-purple-600 dark:text-purple-400">
                      当前可用的AI模型列表
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6">
                    {models.length > 0 ? (
                      <div className="space-y-4 max-h-96 overflow-y-auto">
                        {Object.entries(modelsByProvider).map(([provider, providerModels]) => (
                          <div key={provider}>
                            <h4 className="font-semibold text-sm text-slate-700 dark:text-slate-300 mb-2 flex items-center justify-between">
                              <span>{provider}</span>
                              <Badge variant="secondary" className="text-xs">
                                {providerModels.length} 个
                              </Badge>
                            </h4>
                            <div className="space-y-2">
                              {providerModels.map((model) => (
                                <div
                                  key={model.id}
                                  className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                      {model.id}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                      {provider}
                                    </p>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => copyToClipboard(model.id, 'modelName')}
                                    className="ml-2 flex-shrink-0 h-6 w-6 p-0"
                                  >
                                    <Copy className="h-3 w-3" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                        <Bot className="h-16 w-16 mx-auto mb-4 opacity-30" />
                        <p className="text-sm">请先验证API Key以查看可用模型</p>
                        <p className="text-xs mt-1">模型将按提供商分组显示</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* API端点信息 */}
            <Card>
              <CardHeader>
                <CardTitle>API端点信息</CardTitle>
                <CardDescription>
                  可用的API接口地址
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">健康检查</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">GET /api/health</p>
                    </div>
                    <Badge variant="outline">健康</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">模型列表</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">GET /api/v1/models</p>
                    </div>
                    <Badge variant="outline">GET</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">聊天完成</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">POST /api/v1/chat/completions</p>
                    </div>
                    <Badge variant="outline">POST</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {!isProductionEnvironment && (
            <TabsContent value="logs" className="space-y-6">
              {/* 日志统计和文件管理 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 日志统计 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      日志统计
                    </CardTitle>
                    <CardDescription>
                      当前日志系统的统计信息
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLogStatsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin mr-2" />
                        <span>加载中...</span>
                      </div>
                    ) : logStats ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg">
                            <p className="text-sm text-slate-600 dark:text-slate-400">文件数量</p>
                            <p className="text-2xl font-bold">{logStats.totalFiles}</p>
                          </div>
                          <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg">
                            <p className="text-sm text-slate-600 dark:text-slate-400">总大小</p>
                            <p className="text-2xl font-bold">{logStats.totalSizeMB} MB</p>
                          </div>
                        </div>
                        
                        {logStats.oldestFile && (
                          <div className="text-sm">
                            <p className="text-slate-600 dark:text-slate-400">最早文件</p>
                            <p className="font-medium">{logStats.oldestFile}</p>
                          </div>
                        )}
                        
                        {logStats.newestFile && (
                          <div className="text-sm">
                            <p className="text-slate-600 dark:text-slate-400">最新文件</p>
                            <p className="font-medium">{logStats.newestFile}</p>
                          </div>
                        )}
                        
                        <div className="flex gap-2 pt-2">
                          <Button 
                            onClick={fetchLogStats}
                            variant="outline"
                            size="sm"
                          >
                            <RefreshCw className="h-4 w-4 mr-1" />
                            刷新
                          </Button>
                          <Button 
                            onClick={handleLogCleanup}
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            清理
                          </Button>
                          <Button 
                            onClick={handleLogRotate}
                            variant="outline"
                            size="sm"
                          >
                            <RefreshCw className="h-4 w-4 mr-1" />
                            轮换
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500">
                        <FileText className="h-12 w-12 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">无法加载日志统计</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* 日志文件列表 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Download className="h-5 w-5" />
                      日志文件
                    </CardTitle>
                    <CardDescription>
                      所有可用的日志文件列表
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {logFiles.length > 0 ? (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {logFiles.map((file, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded border">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{file.name}</p>
                              <p className="text-xs text-slate-500">{file.sizeMB} MB</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={file.isArchive ? "secondary" : "default"}>
                                {file.isArchive ? "归档" : "活跃"}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500">
                        <Download className="h-12 w-12 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">暂无日志文件</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* 日志查看器 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    日志查看器
                  </CardTitle>
                  <CardDescription>
                    查看和过滤系统日志
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* 过滤控件 */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="logDate">日期</Label>
                        <Input
                          id="logDate"
                          type="date"
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="logLevel">日志级别</Label>
                        <Select value={logLevel} onValueChange={setLogLevel}>
                          <SelectTrigger id="logLevel">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ALL">全部</SelectItem>
                            <SelectItem value="ERROR">错误</SelectItem>
                            <SelectItem value="WARN">警告</SelectItem>
                            <SelectItem value="INFO">信息</SelectItem>
                            <SelectItem value="DEBUG">调试</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="logLines">行数</Label>
                        <Select value={logLines.toString()} onValueChange={(value) => setLogLines(parseInt(value))}>
                          <SelectTrigger id="logLines">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="50">50行</SelectItem>
                            <SelectItem value="100">100行</SelectItem>
                            <SelectItem value="200">200行</SelectItem>
                            <SelectItem value="500">500行</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="includeArchive">包含归档</Label>
                        <div className="flex items-center space-x-2 pt-2">
                          <input
                            id="includeArchive"
                            type="checkbox"
                            checked={includeArchive}
                            onChange={(e) => setIncludeArchive(e.target.checked)}
                            className="rounded"
                          />
                          <Label htmlFor="includeArchive" className="text-sm">包含归档文件</Label>
                        </div>
                      </div>
                    </div>
                    
                    {/* 日志内容 */}
                    <div className="border rounded-lg">
                      {isLogsLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-6 w-6 animate-spin mr-2" />
                          <span>加载日志中...</span>
                        </div>
                      ) : logEntries.length > 0 ? (
                        <div className="max-h-96 overflow-y-auto">
                          {logEntries.map((entry, index) => (
                            <div
                              key={index}
                              className={`p-3 border-b last:border-b-0 text-sm font-mono text-xs ${
                                entry.level === 'ERROR' ? 'bg-red-50 dark:bg-red-950/20' :
                                entry.level === 'WARN' ? 'bg-yellow-50 dark:bg-yellow-950/20' :
                                entry.level === 'INFO' ? 'bg-blue-50 dark:bg-blue-950/20' :
                                entry.level === 'DEBUG' ? 'bg-gray-50 dark:bg-gray-800' :
                                'bg-slate-50 dark:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <Badge 
                                  variant={
                                    entry.level === 'ERROR' ? 'destructive' :
                                    entry.level === 'WARN' ? 'default' :
                                    entry.level === 'INFO' ? 'secondary' :
                                    'outline'
                                  }
                                  className="text-xs px-1 py-0 h-5"
                                >
                                  {entry.level}
                                </Badge>
                                <div className="flex-1 min-w-0">
                                  <div className="text-slate-500 dark:text-slate-400 mb-1">
                                    [{entry.timestamp}] [{entry.logger}]
                                  </div>
                                  <div className="text-slate-900 dark:text-slate-100 break-all">
                                    {entry.message}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12 text-slate-500">
                          <FileText className="h-16 w-16 mx-auto mb-4 opacity-30" />
                          <p className="text-sm">暂无日志数据</p>
                          <p className="text-xs mt-1">请选择日期并调整过滤条件</p>
                        </div>
                      )}
                    </div>
                    
                    {/* 操作按钮 */}
                    <div className="flex gap-2">
                      <Button 
                        onClick={fetchLogs}
                        disabled={isLogsLoading}
                        variant="outline"
                        size="sm"
                      >
                        <RefreshCw className="h-4 w-4 mr-1" />
                        刷新日志
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        {/* Footer */}
        <div className="text-center mt-12 pt-8 border-t border-slate-200 dark:border-slate-700">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            项目开源 · 由 <span className="font-medium">三文鱼</span> 开发
          </p>
          <div className="mt-2">
            <a
              href="https://linux.do/u/462642146/summary"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm"
            >
              🐟 Linux DO @三文鱼
            </a>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
            感谢使用Highlight 2 API代理服务
          </p>
        </div>
      </div>
    </div>
  );
}