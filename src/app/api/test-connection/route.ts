import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // 简单的连接测试
    const response = await fetch('https://chat-backend.highlightai.com/api/v1/auth/profile', {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      highlightApi: {
        reachable: response.status >= 200 && response.status < 500,
        status: response.status,
        statusText: response.statusText
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        hostname: process.env.HOSTNAME || 'unknown'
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