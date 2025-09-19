#!/usr/bin/env node

// 直接测试Highlight API的原始响应
const API_KEY = "eyJydCI6IkFnMnVSZ0xpWTBxSEIzaFoyUlBSNXdmNlEiLCJ1c2VyX2lkIjoidXNlcl8wMUs1OTdRNjJDN0FUUVMzQzVKUkczSDBKUCIsImVtYWlsIjoiZXJpYzkwOTExNkBuaGhhd2EuZWR1LmtnIiwiY2xpZW50X3V1aWQiOiIwMDA0OGM0Yi01NDAzLTQ5NGMtODUwZi1jNzExOTY0N2VjY2EifQ==";

// 解析API Key获取用户信息
function parseApiKey(apiKeyBase64: string) {
  try {
    const decoded = Buffer.from(apiKeyBase64, 'base64').toString('utf8');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

async function testHighlightAPI() {
  try {
    const userInfo = parseApiKey(API_KEY);
    if (!userInfo) {
      console.error("Failed to parse API key");
      return;
    }
    
    console.log("User info:", userInfo);
    
    // 1. 获取access token
    console.log("\n1. Getting access token...");
    const tokenResponse = await fetch("https://chat-backend.highlightai.com/api/v1/auth/refresh", {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken: userInfo.rt }),
    });
    
    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("Token refresh failed:", tokenResponse.status, errorText);
      return;
    }
    
    const tokenData = await tokenResponse.json();
    if (!tokenData.success) {
      console.error("Token refresh failed:", tokenData);
      return;
    }
    
    const accessToken = tokenData.data.accessToken;
    console.log("Access token obtained successfully");
    
    // 2. 获取模型列表
    console.log("\n2. Getting models...");
    const modelsResponse = await fetch("https://chat-backend.highlightai.com/api/v1/models", {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Highlight/1.3.61 Chrome/132.0.6834.210 Electron/34.5.8 Safari/537.36',
      },
    });
    
    if (!modelsResponse.ok) {
      const errorText = await modelsResponse.text();
      console.error("Models API failed:", modelsResponse.status, errorText);
      return;
    }
    
    const modelsData = await modelsResponse.json();
    console.log("Models API success! Found", modelsData.data.length, "models");
    
    // 找到gpt-4o模型的ID
    const gpt4Model = modelsData.data.find((model: any) => model.name === "gpt-4o");
    if (!gpt4Model) {
      console.error("gpt-4o model not found");
      return;
    }
    
    console.log("gpt-4o model ID:", gpt4Model.id);
    
    // 3. 测试聊天完成（非流式）
    console.log("\n3. Testing chat completion (non-streaming)...");
    
    const chatData = {
      prompt: "user: Hello, how are you?",
      attachedContext: [],
      modelId: gpt4Model.id, // 使用正确的模型ID
      additionalTools: [],
      backendPlugins: [],
      useMemory: false,
      useKnowledge: false,
      ephemeral: false,
      timezone: "Asia/Hong_Kong",
    };
    
    const chatResponse = await fetch("https://chat-backend.highlightai.com/api/v1/chat", {
      method: 'POST',
      headers: {
        "accept": "*/*",
        "accept-encoding": "gzip, deflate, br, zstd",
        "accept-language": "zh-CN",
        "authorization": `Bearer ${accessToken}`,
        "content-type": "application/json",
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Highlight/1.3.61 Chrome/132.0.6834.210 Electron/34.5.8 Safari/537.36",
      },
      body: JSON.stringify(chatData),
    });
    
    console.log("Chat response status:", chatResponse.status);
    console.log("Chat response headers:", Object.fromEntries(chatResponse.headers));
    
    if (!chatResponse.ok) {
      const errorText = await chatResponse.text();
      console.error("Chat API failed:", errorText);
      return;
    }
    
    // 读取响应体
    const responseText = await chatResponse.text();
    console.log("Raw response text:", responseText);
    
    // 检查是否是SSE格式
    if (responseText.includes('data: ')) {
      console.log("Response appears to be in SSE format");
      
      // 解析SSE数据
      const lines = responseText.split('\n');
      let fullContent = "";
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.substring(6).trim();
          if (data && data !== '[DONE]') {
            try {
              const eventData = JSON.parse(data);
              console.log("SSE event data:", JSON.stringify(eventData, null, 2));
              
              if (eventData.type === "text") {
                const content = eventData.content || "";
                if (content) {
                  fullContent += content;
                  console.log("Content chunk:", content);
                }
              }
            } catch (e) {
              console.error("Failed to parse SSE data:", data, "Error:", e);
            }
          }
        }
      }
      
      console.log("Full content:", fullContent);
    } else {
      try {
        const responseData = JSON.parse(responseText);
        console.log("Parsed response data:", JSON.stringify(responseData, null, 2));
      } catch (e) {
        console.error("Failed to parse response as JSON:", e);
      }
    }
    
  } catch (error) {
    console.error("Test failed with error:", error);
  }
}

// 运行测试
testHighlightAPI();