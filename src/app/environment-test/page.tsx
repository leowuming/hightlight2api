'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Server, Monitor, Loader2 } from 'lucide-react';

interface EnvironmentInfo {
  isProductionEnvironment: boolean;
  environmentVariables: {
    FC_FUNCTION_NAME: string | null;
    FC_ACCOUNT_ID: string | null;
    NODE_ENV: string | null;
    VERCEL: string | null;
  };
  hostname: string;
  userAgent: string;
  timestamp: string;
}

export default function EnvironmentTestPage() {
  const [environmentInfo, setEnvironmentInfo] = useState<EnvironmentInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchEnvironmentInfo();
  }, []);

  const fetchEnvironmentInfo = async () => {
    try {
      const response = await fetch('/api/environment-test');
      const data = await response.json();
      
      if (data.success) {
        setEnvironmentInfo(data.data);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('获取环境信息失败');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin" />
            <p>正在加载环境信息...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !environmentInfo) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="p-4 border border-red-200 bg-red-50 rounded-lg">
          <p className="text-red-800">错误: {error}</p>
        </div>
      </div>
    );
  }

  const { isProductionEnvironment } = environmentInfo;

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">环境检测测试页面</h1>
        <p className="text-muted-foreground">
          测试在不同环境下Tab显示功能
        </p>
      </div>

      {/* 环境信息卡片 */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            当前环境信息
          </CardTitle>
          <CardDescription>
            系统检测到的环境配置信息
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="font-medium">环境类型:</p>
              <Badge variant={isProductionEnvironment ? "destructive" : "default"}>
                {isProductionEnvironment ? "生产环境" : "开发环境"}
              </Badge>
            </div>
            <div>
              <p className="font-medium">主机名:</p>
              <p className="text-sm text-muted-foreground">{environmentInfo.hostname}</p>
            </div>
            <div>
              <p className="font-medium">FC_FUNCTION_NAME:</p>
              <p className="text-sm text-muted-foreground">
                {environmentInfo.environmentVariables.FC_FUNCTION_NAME || "未设置"}
              </p>
            </div>
            <div>
              <p className="font-medium">FC_ACCOUNT_ID:</p>
              <p className="text-sm text-muted-foreground">
                {environmentInfo.environmentVariables.FC_ACCOUNT_ID || "未设置"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tab功能测试 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="h-5 w-5" />
            Tab显示功能测试
          </CardTitle>
          <CardDescription>
            根据环境动态显示/隐藏系统日志Tab
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="main" className="w-full">
            <TabsList className={`grid w-full max-w-md mx-auto mb-8 ${isProductionEnvironment ? 'grid-cols-1' : 'grid-cols-2'}`}>
              <TabsTrigger value="main">主要功能</TabsTrigger>
              {!isProductionEnvironment && (
                <TabsTrigger value="logs">系统日志</TabsTrigger>
              )}
            </TabsList>
            
            {isProductionEnvironment && (
              <div className="mb-6">
                <div className="p-4 border border-orange-200 bg-orange-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-orange-600" />
                    <p className="text-orange-800 font-medium">
                      当前为生产环境，系统日志功能已禁用以确保安全性
                    </p>
                  </div>
                  <p className="text-orange-700 text-sm mt-2">
                    如需查看日志，请在开发环境中访问。
                  </p>
                </div>
              </div>
            )}
            
            <TabsContent value="main" className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-medium mb-2">主要功能区域</h3>
                  <p className="text-muted-foreground">
                    这里显示主要功能，包括API Key生成、模型测试等核心功能。
                    在所有环境中都会显示此区域。
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
            
            {!isProductionEnvironment && (
              <TabsContent value="logs" className="space-y-4">
                <Card>
                  <CardContent className="pt-6">
                    <h3 className="font-medium mb-2">系统日志区域</h3>
                    <p className="text-muted-foreground">
                      这里显示系统日志，只有在开发环境中才会显示此区域。
                      在生产环境中，此Tab会被完全隐藏。
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}