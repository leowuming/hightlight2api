import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    console.log("Simple health check called");
    
    const healthInfo = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'unknown',
      nodeVersion: process.version,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      highlightBaseUrl: process.env.HIGHLIGHT_BASE_URL || 'https://chat-backend.highlightai.com'
    };

    console.log("Health check response:", healthInfo);

    return NextResponse.json(healthInfo);
  } catch (error) {
    console.error("Simple health check error:", error);
    
    return NextResponse.json(
      { 
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}