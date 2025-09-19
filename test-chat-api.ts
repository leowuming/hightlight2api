#!/usr/bin/env node

// 测试聊天API的脚本
const API_KEY = "eyJydCI6IkFnMnVSZ0xpWTBxSEIzaFoyUlBSNXdmNlEiLCJ1c2VyX2lkIjoidXNlcl8wMUs1OTdRNjJDN0FUUVMzQzVKUkczSDBKUCIsImVtYWlsIjoiZXJpYzkwOTExNkBuaGhhd2EuZWR1LmtnIiwiY2xpZW50X3V1aWQiOiIwMDA0OGM0Yi01NDAzLTQ5NGMtODUwZi1jNzExOTY0N2VjY2EifQ==";

// 测试数据
const testMessages = [
  {
    role: "user",
    content: "Hello, how are you?"
  }
];

async function testChatAPI() {
  try {
    console.log("Testing chat API with key:", API_KEY.substring(0, 50) + "...");
    
    // 1. 首先测试模型列表
    console.log("\n1. Testing models list...");
    const modelsResponse = await fetch("http://localhost:3000/api/v1/models", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      }
    });
    
    if (!modelsResponse.ok) {
      const errorText = await modelsResponse.text();
      console.error("Models API failed:", modelsResponse.status, errorText);
      return;
    }
    
    const modelsData = await modelsResponse.json();
    console.log("Models API success! Found", modelsData.data.length, "models:");
    modelsData.data.forEach((model: any, index: number) => {
      console.log(`  ${index + 1}. ${model.id} (${model.owned_by})`);
    });
    
    // 2. 测试聊天完成（非流式）
    console.log("\n2. Testing chat completion (non-streaming)...");
    const chatResponse = await fetch("http://localhost:3000/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: testMessages,
        stream: false
      })
    });
    
    if (!chatResponse.ok) {
      const errorText = await chatResponse.text();
      console.error("Chat API (non-streaming) failed:", chatResponse.status, errorText);
    } else {
      const chatData = await chatResponse.json();
      console.log("Chat API (non-streaming) success!");
      console.log("Response:", JSON.stringify(chatData, null, 2));
    }
    
    // 3. 测试聊天完成（流式）
    console.log("\n3. Testing chat completion (streaming)...");
    const streamResponse = await fetch("http://localhost:3000/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: testMessages,
        stream: true
      })
    });
    
    if (!streamResponse.ok) {
      const errorText = await streamResponse.text();
      console.error("Chat API (streaming) failed:", streamResponse.status, errorText);
    } else {
      console.log("Chat API (streaming) success! Reading stream...");
      
      const reader = streamResponse.body?.getReader();
      if (reader) {
        let fullContent = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const text = new TextDecoder().decode(value);
          const lines = text.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.substring(6).trim();
              if (data && data !== '[DONE]') {
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.choices && parsed.choices[0] && parsed.choices[0].delta && parsed.choices[0].delta.content) {
                    fullContent += parsed.choices[0].delta.content;
                    process.stdout.write(parsed.choices[0].delta.content);
                  }
                } catch (e) {
                  // 忽略JSON解析错误
                }
              }
            }
          }
        }
        
        console.log("\n\nStreaming completed. Full content:");
        console.log(fullContent);
      }
    }
    
  } catch (error) {
    console.error("Test failed with error:", error);
  }
}

// 运行测试
testChatAPI();