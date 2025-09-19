import { NextRequest } from 'next/server';
import { chatCompletion, parseApiKey } from '@/lib/highlight-service';

export async function POST(request: NextRequest) {
  try {
    console.log("Chat API called");
    
    // 获取Bearer token
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("Missing authorization token in chat completion");
      return new Response(
        JSON.stringify({ error: "Missing authorization token" }),
        { 
          status: 401,
          headers: { "Content-Type": "application/json" }
        }
      );
    }
    
    const token = authHeader.substring(7);
    const userInfo = parseApiKey(token);
    if (!userInfo || !userInfo.rt) {
      console.log("Invalid authorization token in chat completion");
      return new Response(
        JSON.stringify({ error: "Invalid authorization token" }),
        { 
          status: 401,
          headers: { "Content-Type": "application/json" }
        }
      );
    }
    
    const reqData = await request.json();
    
    console.log("Chat completion request received", { 
      userId: userInfo.user_id,
      model: reqData.model,
      messageCount: reqData.messages?.length || 0,
      isStream: reqData.stream || false
    });
    
    // 调用聊天完成功能
    const response = await chatCompletion(userInfo, reqData);
    
    console.log("Chat completion completed successfully", { 
      userId: userInfo.user_id,
      model: reqData.model
    });
    
    return response;
  } catch (error) {
    console.error("Chat completion error:", error);
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Internal server error" 
      }),
      { 
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}

// 处理OPTIONS请求（CORS预检）
export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
      "Access-Control-Max-Age": "86400",
    },
  });
}