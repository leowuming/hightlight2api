import { NextRequest, NextResponse } from 'next/server';
import { login } from '@/lib/highlight-service';

export async function POST(request: NextRequest) {
  try {
    console.log("Login API called");
    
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
    
    const userInfo = await login(code);
    
    console.log("Login successful for user:", userInfo.user_id);
    
    return NextResponse.json(userInfo);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    
    console.error("Login error:", errorMessage);
    
    // 检查是否是网络连接问题
    const isNetworkError = errorMessage.includes("网络连接失败") ||
                          errorMessage.includes("请求超时") ||
                          errorMessage.includes("无法访问") ||
                          errorMessage.includes("fetch") &&
                          (errorMessage.includes("Failed to fetch") || errorMessage.includes("NetworkError"));
    
    // 检查是否是授权代码相关的错误，这些应该返回400而不是500
    const isAuthError = errorMessage.includes("授权代码已过期或无效") || 
                       errorMessage.includes("授权代码不存在") ||
                       errorMessage.includes("授权代码已被使用过") ||
                       errorMessage.includes("请求过于频繁");
    
    // 检查是否是函数计算环境
    const isFunctionCompute = !!process.env.FC_FUNCTION_NAME || 
                           !!process.env.FC_ACCOUNT_ID ||
                           !!request.headers.get('x-fc-request-id');
    
    console.log("Error classification:", {
      isNetworkError,
      isAuthError,
      isFunctionCompute
    });
    
    // 如果是网络错误且在函数计算环境中，提供更友好的错误信息
    if (isNetworkError && isFunctionCompute) {
      return NextResponse.json(
        { 
          error: "服务暂时不可用：当前运行环境网络受限。请联系管理员配置网络访问权限或稍后重试。",
          errorType: "network_error",
          environment: "function_compute"
        },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: isAuthError ? 400 : (isNetworkError ? 503 : 500) }
    );
  }
}