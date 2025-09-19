import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    console.log("Simple login test called");
    
    const body = await request.json();
    const code = body.code;
    
    console.log("Login request received with code length:", code?.length || 0);
    
    if (!code) {
      console.log("Missing code parameter");
      return NextResponse.json(
        { error: "Missing code parameter" },
        { status: 400 }
      );
    }
    
    // 检查是否在函数计算环境中
    const isFunctionCompute = !!process.env.FC_FUNCTION_NAME || 
                           !!process.env.FC_ACCOUNT_ID ||
                           !!request.headers.get('x-fc-request-id');
    
    console.log("Function compute environment detected:", isFunctionCompute);
    
    if (isFunctionCompute) {
      console.log("Function compute details:", {
        fcFunctionName: process.env.FC_FUNCTION_NAME,
        fcAccountId: process.env.FC_ACCOUNT_ID,
        fcRequestId: request.headers.get('x-fc-request-id')
      });
    }
    
    // 简单的响应，不调用外部服务
    const response = {
      message: "Login test successful",
      codeReceived: !!code,
      codeLength: code.length,
      environment: {
        isFunctionCompute,
        nodeEnv: process.env.NODE_ENV
      },
      timestamp: new Date().toISOString()
    };
    
    console.log("Simple login test response:", response);
    
    return NextResponse.json(response);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    
    console.error("Simple login test error:", errorMessage);
    console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace");
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}