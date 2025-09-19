#!/bin/bash

echo "测试环境检测功能..."
echo "=================="

# 测试环境检查API
echo "1. 测试环境检查API:"
curl -s http://localhost:3000/api/environment-check | jq .

echo -e "\n2. 测试首页是否正常加载:"
curl -s -I http://localhost:3000/ | head -5

echo -e "\n3. 测试环境测试页面:"
curl -s -I http://localhost:3000/environment-test | head -5

echo -e "\n4. 测试LogsViewer组件是否被正确排除:"
# 检查是否包含LogsViewer相关代码
if curl -s http://localhost:3000/ | grep -q "系统日志"; then
    echo "✓ 系统日志Tab存在"
else
    echo "✗ 系统日志Tab不存在"
fi

echo -e "\n测试完成！"