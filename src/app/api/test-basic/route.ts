import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    console.log("Basic test GET called");
    
    const envInfo = {
      timestamp: new Date().toISOString(),
      method: 'GET',
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch
      },
      env: {
        NODE_ENV: process.env.NODE_ENV,
        HOSTNAME: process.env.HOSTNAME,
        PORT: process.env.PORT,
        FC_FUNCTION_NAME: process.env.FC_FUNCTION_NAME,
        FC_ACCOUNT_ID: process.env.FC_ACCOUNT_ID
      },
      memory: process.memoryUsage(),
      uptime: process.uptime()
    };

    console.log("Basic test response:", envInfo);
    
    return NextResponse.json({
      status: 'ok',
      message: 'Basic GET test successful',
      data: envInfo
    });
  } catch (error) {
    console.error("Basic test GET error:", error);
    return NextResponse.json({
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("Basic test POST called");
    
    const body = await request.json();
    console.log("Basic test POST body:", body);
    
    const fcRequestId = request.headers.get('x-fc-request-id');
    const isFunctionCompute = !!process.env.FC_FUNCTION_NAME || 
                           !!process.env.FC_ACCOUNT_ID ||
                           !!fcRequestId;
    
    const response = {
      status: 'ok',
      message: 'Basic POST test successful',
      timestamp: new Date().toISOString(),
      receivedData: body,
      headers: {
        'x-fc-request-id': fcRequestId,
        'user-agent': request.headers.get('user-agent'),
        'content-type': request.headers.get('content-type')
      },
      environment: {
        isFunctionCompute,
        nodeEnv: process.env.NODE_ENV,
        fcFunctionName: process.env.FC_FUNCTION_NAME,
        fcAccountId: process.env.FC_ACCOUNT_ID
      }
    };
    
    console.log("Basic test POST response:", response);
    
    return NextResponse.json(response);
  } catch (error) {
    console.error("Basic test POST error:", error);
    return NextResponse.json({
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}