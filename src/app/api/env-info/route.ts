import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // 返回详细的环境信息
    const envInfo = {
      timestamp: new Date().toISOString(),
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch
      },
      env: {
        NODE_ENV: process.env.NODE_ENV,
        HOSTNAME: process.env.HOSTNAME,
        PORT: process.env.PORT
      },
      memory: process.memoryUsage(),
      uptime: process.uptime(),
      cwd: process.cwd(),
      argv: process.argv.slice(0, 3) // 只显示前3个参数
    };

    // 测试基本的网络功能
    const networkTest = await testNetworkConnectivity();

    return NextResponse.json({
      status: 'ok',
      data: {
        ...envInfo,
        network: networkTest
      }
    });
  } catch (error) {
    return NextResponse.json({
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

async function testNetworkConnectivity() {
  const results = {};

  // 测试Highlight API
  try {
    const start = Date.now();
    const response = await fetch('https://chat-backend.highlightai.com/api/v1/auth/profile', {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    const end = Date.now();
    
    results['highlight_api'] = {
      reachable: response.status >= 200 && response.status < 500,
      status: response.status,
      statusText: response.statusText,
      responseTime: end - start
    };
  } catch (error) {
    results['highlight_api'] = {
      reachable: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }

  // 测试Google
  try {
    const start = Date.now();
    const response = await fetch('https://www.google.com', {
      method: 'HEAD'
    });
    const end = Date.now();
    
    results['google'] = {
      reachable: response.status >= 200 && response.status < 500,
      status: response.status,
      statusText: response.statusText,
      responseTime: end - start
    };
  } catch (error) {
    results['google'] = {
      reachable: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }

  return results;
}