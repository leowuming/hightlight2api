import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // 收集系统信息
    const systemInfo = {
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        hostname: process.env.HOSTNAME || 'unknown',
        cwd: process.cwd()
      },
      memory: process.memoryUsage(),
      uptime: process.uptime(),
      cpuUsage: process.cpuUsage()
    };

    // 测试基本功能
    const basicTests = {
      crypto: {
        available: typeof crypto !== 'undefined',
        randomUUID: typeof crypto.randomUUID === 'function',
        subtle: typeof crypto.subtle === 'object'
      },
      fetch: {
        available: typeof fetch === 'function'
      },
      buffer: {
        available: typeof Buffer !== 'undefined'
      }
    };

    // 测试网络连接
    const networkTests = {};
    
    try {
      const highlightResponse = await fetch('https://chat-backend.highlightai.com/api/v1/auth/profile', {
        method: 'HEAD',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });
      
      networkTests['highlight'] = {
        reachable: highlightResponse.status >= 200 && highlightResponse.status < 500,
        status: highlightResponse.status,
        statusText: highlightResponse.statusText
      };
    } catch (error) {
      networkTests['highlight'] = {
        reachable: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    // 测试Google DNS作为网络连通性检查
    try {
      const googleResponse = await fetch('https://8.8.8.8:53', {
        method: 'HEAD',
        timeout: 5000
      });
      networkTests['google_dns'] = {
        reachable: true
      };
    } catch (error) {
      networkTests['google_dns'] = {
        reachable: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      system: systemInfo,
      tests: basicTests,
      network: networkTests
    });
  } catch (error) {
    return NextResponse.json({
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}