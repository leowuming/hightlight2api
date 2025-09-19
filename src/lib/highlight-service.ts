import { H7t, getIdentifier, parseJwtPayload, parseApiKey } from './highlight-crypto';

// 常量定义
const HIGHLIGHT_BASE_URL = "https://chat-backend.highlightai.com";
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Highlight/1.3.61 Chrome/132.0.6834.210 Electron/34.5.8 Safari/537.36";

// 用户信息接口
export interface UserInfo {
  rt: string;
  user_id: string;
  email: string;
  client_uuid: string;
}

// 消息接口
export interface Message {
  role: string;
  content: string | OpenAIMessageContent[] | null;
  tool_call_id?: string;
  tool_calls?: any[];
}

// OpenAI消息内容接口
export interface OpenAIMessageContent {
  type: "text" | "image_url";
  text?: string;
  image_url?: { [key: string]: string };
}

// OpenAI工具接口
export interface OpenAITool {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: any;
  };
}

// 聊天完成请求接口
export interface ChatCompletionRequest {
  messages: Message[];
  stream?: boolean;
  model?: string;
  tools?: OpenAITool[];
}

// 全局缓存
const accessTokens: Map<string, { access_token: string; expires_at: number }> = new Map();
const modelCache: Map<string, any> = new Map();

// 登录功能
export async function login(code: string): Promise<UserInfo> {
  console.log("开始登录流程...");
  
  // 首先检查网络连通性 - 简化版本
  try {
    console.log("检查网络连通性...");
    const testResponse = await fetch(`${HIGHLIGHT_BASE_URL}/api/v1/auth/profile`, {
      method: 'HEAD',
      headers: {
        'User-Agent': USER_AGENT,
      }
    });
    
    console.log("网络检查结果:", testResponse.status);
    
    if (!testResponse.ok && testResponse.status !== 401) {
      throw new Error(`无法连接到Highlight API服务，状态码: ${testResponse.status}`);
    }
  } catch (error) {
    console.error("网络检查失败:", error);
    if (error instanceof Error && error.message.includes('fetch')) {
      throw new Error("网络连接失败：无法访问Highlight API服务。请检查网络配置或联系管理员。");
    }
    throw new Error(`网络检查失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
  
  const chromeDeviceId = crypto.randomUUID();
  const deviceId = crypto.randomUUID();
  
  // 第一步：交换code获取tokens - 简化版本
  console.log("开始交换code获取tokens...");
  let exchangeResponse;
  try {
    exchangeResponse = await fetch(`${HIGHLIGHT_BASE_URL}/api/v1/auth/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        code: code,
        amplitudeDeviceId: chromeDeviceId,
      }),
    });
    
    console.log("交换code响应状态:", exchangeResponse.status);
  } catch (error) {
    console.error("交换code请求失败:", error);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error("请求超时：连接Highlight API服务超时。请稍后重试或检查网络配置。");
    }
    throw new Error(`网络请求失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
  
  if (!exchangeResponse.ok) {
    const errorText = await exchangeResponse.text();
    console.error(`HTTP错误: ${exchangeResponse.status} ${errorText}`);
    
    // Try to parse the error response
    let errorData;
    try {
      errorData = JSON.parse(errorText);
    } catch {
      // If we can't parse JSON, use the text as is
      console.debug('Failed to parse error response as JSON:', errorText);
    }
    
    // Extract error message with better fallback handling
    const rawErrorMessage = errorData?.error || errorText || `HTTP ${exchangeResponse.status} error`;
    console.debug('Raw error message:', rawErrorMessage);
    
    if (exchangeResponse.status === 500) {
      // Check if the error message indicates expired/invalid code
      if (rawErrorMessage.includes("expired") || rawErrorMessage.includes("invalid") || rawErrorMessage.includes("has expired or is invalid")) {
        throw new Error("授权代码已过期或无效。请重新登录获取新的授权代码。每个授权代码只能使用一次，且有效时间有限。");
      } else {
        throw new Error(`Highlight API服务器错误: ${rawErrorMessage}`);
      }
    } else if (exchangeResponse.status === 400) {
      // Check if the error message indicates expired/invalid code
      if (rawErrorMessage.includes("expired") || rawErrorMessage.includes("invalid") || rawErrorMessage.includes("has expired or is invalid")) {
        throw new Error("授权代码已过期或无效。请重新登录获取新的授权代码。每个授权代码只能使用一次，且有效时间有限。");
      } else {
        throw new Error(`请求失败: ${rawErrorMessage}`);
      }
    } else {
      throw new Error(`登录服务暂时不可用 (错误代码: ${exchangeResponse.status}): ${rawErrorMessage}`);
    }
  }
  
  const exchangeData = await exchangeResponse.json();
  if (!exchangeData.success) {
    console.error(`登录失败详情:`, exchangeData);
    
    // 友好的错误消息映射
    const rawErrorMessage = exchangeData.error || "未知错误";
    console.debug('Exchange API error message:', rawErrorMessage);
    
    if (rawErrorMessage.includes("expired") || rawErrorMessage.includes("invalid") || rawErrorMessage.includes("has expired or is invalid")) {
      throw new Error("授权代码已过期或无效。请重新登录获取新的授权代码。每个授权代码只能使用一次，且有效时间有限。");
    } else if (rawErrorMessage.includes("not found")) {
      throw new Error("授权代码不存在，请检查是否复制完整。");
    } else if (rawErrorMessage.includes("already used")) {
      throw new Error("此授权代码已被使用过，请重新登录获取新的代码。");
    } else if (rawErrorMessage.includes("rate limit")) {
      throw new Error("请求过于频繁，请稍等片刻后重试。");
    } else {
      throw new Error(`登录失败: ${rawErrorMessage}。如果问题持续存在，请重新获取授权代码。`);
    }
  }
  
  const accessToken = exchangeData.data.accessToken;
  const refreshToken = exchangeData.data.refreshToken;
  
  // 第二步：注册客户端
  let clientResponse;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时
    
    clientResponse = await fetch(`${HIGHLIGHT_BASE_URL}/api/v1/users/me/client`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        client_uuid: deviceId,
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.warn(`客户端注册超时，但继续进行...`);
    } else {
      console.warn(`客户端注册失败: ${error instanceof Error ? error.message : '未知错误'}，但继续进行...`);
    }
  }
  
  if (!clientResponse || !clientResponse.ok) {
    console.warn(`客户端注册失败: ${clientResponse?.status || '未知'}，但继续进行...`);
  }
  
  // 第三步：获取用户信息
  let profileResponse;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时
    
    profileResponse = await fetch(`${HIGHLIGHT_BASE_URL}/api/v1/auth/profile`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error("获取用户信息超时：连接Highlight API服务超时。请稍后重试。");
    }
    throw new Error(`获取用户信息失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
  
  if (!profileResponse.ok) {
    const errorText = await profileResponse.text();
    console.error(`获取用户信息失败: ${profileResponse.status} ${errorText}`);
    
    // Try to parse the error response
    let errorData;
    try {
      errorData = JSON.parse(errorText);
    } catch {
      // If we can't parse JSON, use the text as is
    }
    
    const errorMessage = errorData?.error || errorText || "无法获取用户信息";
    throw new Error(`获取用户信息失败: ${errorMessage}`);
  }
  
  const profileData = await profileResponse.json();
  const userId = profileData.id;
  const email = profileData.email;
  
  console.log(`登录成功: ${userId} ${email}`);
  
  const userInfo: UserInfo = {
    rt: refreshToken,
    user_id: userId,
    email: email,
    client_uuid: deviceId,
  };
  
  return userInfo;
}

// 刷新访问令牌
export async function refreshAccessToken(rt: string): Promise<string> {
  const response = await fetch(`${HIGHLIGHT_BASE_URL}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken: rt }),
  });
  
  if (!response.ok) {
    throw new Error("无法刷新access token");
  }
  
  const respJson = await response.json();
  if (!respJson.success) {
    throw new Error("刷新access token失败");
  }
  
  const newAccessToken = respJson.data.accessToken;
  const payload = parseJwtPayload(newAccessToken);
  const expiresAt = payload?.exp || Math.floor(Date.now() / 1000) + 3600;
  
  accessTokens.set(rt, {
    access_token: newAccessToken,
    expires_at: expiresAt,
  });
  
  return newAccessToken;
}

// 获取访问令牌
export async function getAccessToken(rt: string): Promise<string> {
  const tokenInfo = accessTokens.get(rt);
  const currentTime = Math.floor(Date.now() / 1000);
  
  if (tokenInfo && tokenInfo.expires_at > currentTime + 60) {
    return tokenInfo.access_token;
  }
  
  return await refreshAccessToken(rt);
}

// 从上游获取模型列表
export async function fetchModelsFromUpstream(accessToken: string): Promise<void> {
  const response = await fetch(`${HIGHLIGHT_BASE_URL}/api/v1/models`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'User-Agent': USER_AGENT,
    },
  });
  
  if (!response.ok) {
    throw new Error("获取模型列表失败");
  }
  
  const respJson = await response.json();
  if (!respJson.success) {
    throw new Error("获取模型数据失败");
  }
  
  modelCache.clear();
  for (const model of respJson.data) {
    modelCache.set(model.name, {
      id: model.id,
      name: model.name,
      provider: model.provider,
      isFree: model.pricing?.isFree || false,
    });
  }
}

// 获取模型列表
export async function getModels(accessToken: string): Promise<Map<string, any>> {
  if (modelCache.size === 0) {
    await fetchModelsFromUpstream(accessToken);
  }
  return modelCache;
}

// 获取Highlight请求头
export function getHighlightHeaders(accessToken: string, identifier?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "accept": "*/*",
    "accept-encoding": "gzip, deflate, br, zstd",
    "accept-language": "zh-CN",
    "authorization": `Bearer ${accessToken}`,
    "content-type": "application/json",
    "user-agent": USER_AGENT,
  };
  
  if (identifier) {
    headers["identifier"] = identifier;
  }
  
  return headers;
}

// 格式化消息为提示
export function formatMessagesToPrompt(messages: Message[]): string {
  const formattedMessages: string[] = [];
  for (const message of messages) {
    if (message.role) {
      if (message.content) {
        if (Array.isArray(message.content)) {
          for (const item of message.content) {
            formattedMessages.push(`${message.role}: ${item.text}`);
          }
        } else {
          formattedMessages.push(`${message.role}: ${message.content}`);
        }
      }
      if (message.tool_calls) {
        formattedMessages.push(`${message.role}: ${JSON.stringify(message.tool_calls)}`);
      }
      if (message.tool_call_id) {
        formattedMessages.push(`${message.role}: tool_call_id: ${message.tool_call_id} ${message.content}`);
      }
    }
  }
  return formattedMessages.join("\n\n");
}

// 格式化OpenAI工具
export function formatOpenAITools(openaiTools?: OpenAITool[]): any[] {
  if (!openaiTools) return [];
  
  return openaiTools.map(tool => ({
    name: tool.function.name,
    description: tool.function.description,
    parameters: tool.function.parameters,
  }));
}

// 聊天完成功能
export async function chatCompletion(
  userInfo: UserInfo,
  reqData: ChatCompletionRequest
): Promise<Response> {
  if (!userInfo.user_id || !userInfo.client_uuid) {
    return new Response(JSON.stringify({ error: "Invalid authorization token - missing required fields" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }
  
  const accessToken = await getAccessToken(userInfo.rt);
  const models = await getModels(accessToken);
  const modelInfo = models.get(reqData.model || "gpt-4o");
  
  if (!modelInfo) {
    return new Response(JSON.stringify({ error: `Model '${reqData.model}' not found` }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }
  
  const prompt = formatMessagesToPrompt(reqData.messages);
  const tools = formatOpenAITools(reqData.tools);
  const identifier = await getIdentifier(userInfo.user_id, userInfo.client_uuid);
  
  const highlightData = {
    prompt: prompt,
    attachedContext: [],
    modelId: modelInfo.id, // 使用UUID而不是模型名称
    additionalTools: tools,
    backendPlugins: [],
    useMemory: false,
    useKnowledge: false,
    ephemeral: false,
    timezone: "Asia/Hong_Kong",
  };
  
  const headers = getHighlightHeaders(accessToken, identifier);
  
  if (reqData.stream) {
    // 流式响应
    const response = await fetch(`${HIGHLIGHT_BASE_URL}/api/v1/chat`, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(highlightData),
    });
    
    if (!response.ok) {
      return new Response(JSON.stringify({
        error: { message: `Highlight API returned status code ${response.status}`, type: "api_error" }
      }), {
        status: response.status,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    // 如果响应体为空，返回错误
    if (!response.body) {
      return new Response(JSON.stringify({
        error: { message: "No response body from Highlight API", type: "api_error" }
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    const responseId = `chatcmpl-${crypto.randomUUID()}`;
    const created = Math.floor(Date.now() / 1000);
    
    // 创建Transform流来处理和转换流式响应
    const transformStream = new TransformStream({
      async transform(chunk, controller) {
        try {
          const text = new TextDecoder().decode(chunk);
          console.debug('Received chunk from Highlight API:', text);
          
          // 处理Highlight API的SSE格式并转换为OpenAI格式
          const lines = text.split('\n');
          for (const line of lines) {
            // 支持两种格式: "data: {...}" 和 "event: chunk\ndata: {...}"
            if (line.startsWith('data: ') || (line.includes('data: ') && line.includes('{'))) {
              let data = '';
              if (line.startsWith('data: ')) {
                data = line.substring(6).trim();
              } else {
                // 从包含data:的行中提取JSON部分
                const dataStart = line.indexOf('data: ');
                if (dataStart !== -1) {
                  data = line.substring(dataStart + 6).trim();
                }
              }
              
              console.debug('Parsed SSE data:', data);
              
              if (data && data !== '[DONE]') {
                try {
                  const eventData = JSON.parse(data);
                  console.debug('Parsed event data:', eventData);
                  
                  if (eventData.type === "text") {
                    const content = eventData.content || "";
                    if (content) {
                      const chunkData = {
                        id: responseId,
                        object: "chat.completion.chunk",
                        created: created,
                        model: reqData.model || "gpt-4o",
                        choices: [{
                          index: 0,
                          delta: { content: content },
                          finish_reason: null,
                        }],
                      };
                      const chunkString = `data: ${JSON.stringify(chunkData)}\n\n`;
                      console.debug('Sending chunk:', chunkString);
                      controller.enqueue(new TextEncoder().encode(chunkString));
                    }
                  }
                } catch (e) {
                  console.error('Failed to parse SSE data:', data, 'Error:', e);
                  // 忽略无效的JSON数据
                }
              }
            }
          }
        } catch (error) {
          console.error('Error in stream transform:', error);
          // 不要抛出错误，继续处理
        }
      },
      
      async flush(controller) {
        // 发送完成消息
        const finalChunk = {
          id: responseId,
          object: "chat.completion.chunk",
          created: created,
          model: reqData.model || "gpt-4o",
          choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
        };
        controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(finalChunk)}\n\n`));
        controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
      }
    });
    
    // 返回流式响应，添加超时处理
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => {
      timeoutController.abort();
    }, 30000); // 30秒超时
    
    try {
      return new Response(response.body.pipeThrough(transformStream), {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
        },
      });
    } finally {
      clearTimeout(timeoutId);
    }
  } else {
    // 非流式响应 - 严格按照原始代码实现，Highlight API总是返回SSE格式
    const response = await fetch(`${HIGHLIGHT_BASE_URL}/api/v1/chat`, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(highlightData),
    });
    
    if (!response.ok) {
      return new Response(JSON.stringify({
        error: { message: `Highlight API returned status code ${response.status}`, type: "api_error" }
      }), {
        status: response.status,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    // 如果响应体为空，返回错误
    if (!response.body) {
      return new Response(JSON.stringify({
        error: { message: "No response body from Highlight API", type: "api_error" }
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    // 处理非流式响应，但Highlight API返回的是SSE格式，需要像流式一样处理
    let fullResponse = "";
    const reader = response.body.getReader();
    
    if (reader) {
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += new TextDecoder().decode(value);
        
        while (buffer.includes("\n")) {
          const lineEnd = buffer.indexOf("\n");
          const line = buffer.substring(0, lineEnd);
          buffer = buffer.substring(lineEnd + 1);
          
          // 支持两种格式: "data: {...}" 和 "event: chunk\ndata: {...}"
          if (line.startsWith('data: ') || (line.includes('data: ') && line.includes('{'))) {
            let data = '';
            if (line.startsWith('data: ')) {
              data = line.substring(6).trim();
            } else {
              // 从包含data:的行中提取JSON部分
              const dataStart = line.indexOf('data: ');
              if (dataStart !== -1) {
                data = line.substring(dataStart + 6).trim();
              }
            }
            
            if (data) {
              try {
                const eventData = JSON.parse(data);
                if (eventData.type === "text") {
                  const content = eventData.content || "";
                  fullResponse += content;
                }
              } catch {
                // 忽略无效的JSON数据
              }
            }
          }
        }
      }
    }
    
    const responseId = `chatcmpl-${crypto.randomUUID()}`;
    const created = Math.floor(Date.now() / 1000);
    
    const openaiResponse = {
      id: responseId,
      object: "chat.completion",
      created: created,
      model: reqData.model || "gpt-4o",
      choices: [{
        index: 0,
        message: {
          role: "assistant",
          content: fullResponse,
        },
        finish_reason: "stop",
      }],
      usage: {
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
      },
    };
    
    return new Response(JSON.stringify(openaiResponse), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
      },
    });
  }
}

// 重新导出parseApiKey函数
export { parseApiKey };