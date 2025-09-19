'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogsViewer } from '@/components/logs-viewer';
import { LogsManager } from '@/components/logs-manager';
import { FileText, Settings, BarChart3 } from 'lucide-react';

export default function LogsPage() {
  const [activeTab, setActiveTab] = useState('viewer');

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">系统日志管理</h1>
        <p className="text-muted-foreground">
          查看和管理系统运行日志，支持级别过滤、日期查询和文件管理
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="viewer" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            日志查看
          </TabsTrigger>
          <TabsTrigger value="manager" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            日志管理
          </TabsTrigger>
          <TabsTrigger value="stats" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            统计信息
          </TabsTrigger>
        </TabsList>

        <TabsContent value="viewer" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>系统日志查看器</CardTitle>
              <CardDescription>
                查看系统运行日志，支持按日期、级别和文件类型过滤
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LogsViewer />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manager" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>日志文件管理</CardTitle>
              <CardDescription>
                管理日志文件，执行清理、归档等操作
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LogsManager />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>日志统计信息</CardTitle>
              <CardDescription>
                查看日志系统的详细统计信息和配置状态
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LogsManager />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}