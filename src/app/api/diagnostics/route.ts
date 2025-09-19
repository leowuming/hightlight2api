import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    console.log("Diagnostics called");
    
    const diagnostics = {
      timestamp: new Date().toISOString(),
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        hostname: process.env.HOSTNAME || 'unknown'
      },
      memory: process.memoryUsage(),
      uptime: process.uptime(),
      dependencies: {
        next: '15.3.5',
        react: '^19.0.0',
        'prisma': '^6.11.1'
      },
      network: {
        highlightBaseUrl: 'https://chat-backend.highlightai.com'
      },
      crypto: {
        available: typeof crypto !== 'undefined',
        randomUUID: typeof crypto.randomUUID === 'function',
        subtle: typeof crypto.subtle === 'object'
      }
    };

    // 测试网络连接
    try {
      const testResponse = await fetch('https://chat-backend.highlightai.com/api/v1/auth/profile', {
        method: 'HEAD'
      });
      diagnostics.network.highlightReachable = testResponse.status >= 200 && testResponse.status < 500;
      diagnostics.network.highlightStatus = testResponse.status;
    } catch (error) {
      diagnostics.network.highlightReachable = false;
      diagnostics.network.highlightError = error instanceof Error ? error.message : 'Unknown error';
    }

    console.log("Diagnostics response:", diagnostics);

    return NextResponse.json(diagnostics);
  } catch (error) {
    console.error("Diagnostics error:", error);
    
    return NextResponse.json(
      { 
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}