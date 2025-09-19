#!/usr/bin/env node

// 测试不同模型的聊天API响应
const API_KEY = "eyJydCI6IkFnMnVSZ0xpWTBxSEIzaFoyUlBSNXdmNlEiLCJ1c2VyX2lkIjoidXNlcl8wMUs1OTdRNjJDN0FUUVMzQzVKUkczSDBKUCIsImVtYWlsIjoiZXJpYzkwOTExNkBuaGhhd2EuZWR1LmtnIiwiY2xpZW50X3V1aWQiOiIwMDA0OGM0Yi01NDAzLTQ5NGMtODUwZi1jNzExOTY0N2VjY2EifQ==";

// 测试数据
const testMessages = [
  {
    role: "user",
    content: "Hello, how are you?"
  }
];

async function testDifferentModels() {
  try {
    console.log("Testing different models with key:", API_KEY.substring(0, 50) + "...");
    
    // 1. 首先获取模型列表
    console.log("\n1. Getting models list...");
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
    console.log(`Found ${modelsData.data.length} models`);
    
    // 2. 测试前5个模型
    const modelsToTest = modelsData.data.slice(0, 5);
    
    for (const model of modelsToTest) {
      console.log(`\n=== Testing model: ${model.id} (${model.owned_by}) ===`);
      
      try {
        const chatResponse = await fetch("http://localhost:3000/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: model.id,
            messages: testMessages,
            stream: false
          })
        });
        
        if (!chatResponse.ok) {
          const errorText = await chatResponse.text();
          console.error(`❌ Model ${model.id} failed:`, chatResponse.status, errorText);
        } else {
          const chatData = await chatResponse.json();
          const content = chatData.choices?.[0]?.message?.content || "No content";
          
          // 检查是否是账户限制消息
          const isAccountRestricted = content.includes("temporarily restricted access") || 
                                     content.includes("suspicious activity") ||
                                     content.includes("support@highlightai.com");
          
          if (isAccountRestricted) {
            console.log(`⚠️  Model ${model.id}: Account restricted message`);
            console.log(`   Content: ${content.substring(0, 100)}...`);
          } else {
            console.log(`✅ Model ${model.id}: Normal response`);
            console.log(`   Content: ${content.substring(0, 100)}...`);
          }
        }
      } catch (error) {
        console.error(`❌ Model ${model.id} error:`, error.message);
      }
      
      // 添加延迟避免请求过于频繁
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log("\n=== Test Summary ===");
    console.log("If all models return account restricted messages, this indicates:");
    console.log("1. The account is genuinely restricted by Highlight AI");
    console.log("2. Our proxy implementation is working correctly");
    console.log("3. The issue is not technical but account-related");
    
  } catch (error) {
    console.error("Test failed with error:", error);
  }
}

// 运行测试
testDifferentModels();