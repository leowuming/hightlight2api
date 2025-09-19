import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // 检测当前环境
    const isProductionEnvironment = !!process.env.FC_FUNCTION_NAME || 
                                  !!process.env.FC_ACCOUNT_ID;
    
    const environmentInfo = {
      isProductionEnvironment,
      environmentVariables: {
        FC_FUNCTION_NAME: process.env.FC_FUNCTION_NAME || null,
        FC_ACCOUNT_ID: process.env.FC_ACCOUNT_ID || null,
        NODE_ENV: process.env.NODE_ENV || null,
        VERCEL: process.env.VERCEL || null,
      },
      hostname: request.headers.get('host') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      timestamp: new Date().toISOString(),
    };
    
    return NextResponse.json({
      success: true,
      data: environmentInfo,
    });
    
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: (error as Error).message,
    }, { status: 500 });
  }
}