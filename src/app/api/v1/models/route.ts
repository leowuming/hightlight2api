import { NextRequest, NextResponse } from 'next/server';
import { getAccessToken, getModels, parseApiKey } from '@/lib/highlight-service';

export async function GET(request: NextRequest) {
  try {
    console.log("Models API called");
    
    // 获取Bearer token
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("Missing authorization token");
      return NextResponse.json(
        { error: "Missing authorization token" },
        { status: 401 }
      );
    }
    
    const token = authHeader.substring(7);
    const userInfo = parseApiKey(token);
    if (!userInfo || !userInfo.rt) {
      console.log("Invalid authorization token");
      return NextResponse.json(
        { error: "Invalid authorization token" },
        { status: 401 }
      );
    }
    
    console.log("Models request received", { userId: userInfo.user_id });
    
    const accessToken = await getAccessToken(userInfo.rt);
    const models = await getModels(accessToken);
    
    const modelList = Array.from(models.entries()).map(([modelName, modelInfo]) => ({
      id: modelName,
      object: "model",
      created: Math.floor(Date.now() / 1000),
      owned_by: modelInfo.provider,
    }));
    
    console.log("Models retrieved successfully", { 
      modelCount: modelList.length 
    });
    
    return NextResponse.json({
      object: "list",
      data: modelList
    });
  } catch (error) {
    console.error("Models API error:", error);
    
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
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