# AI模拟面试与能力提升软件 API 文档（预留后端 v2）

## 基础约定
- Base URL: `/api`
- 鉴权方式：`Authorization: Bearer <token>`
- 通用响应结构
```json
{
  "code": 0,
  "message": "ok",
  "data": {}
}
```
- 业务错误码建议：`40101 未登录`、`40001 参数错误`、`50001 服务异常`

## 1. 岗位与知识资源

### 1.1 获取可选岗位（用于下拉选择）
- `GET /meta/roles`
- 响应示例
```json
{
  "list": [
    { "id": "java_backend", "name": "Java后端工程师" },
    { "id": "web_frontend", "name": "Web前端工程师" }
  ]
}
```

### 1.2 获取岗位知识库内容
- `GET /knowledge?roleId=java_backend|web_frontend`
- 响应示例
```json
{
  "roleId": "java_backend",
  "items": [
    {
      "id": "java-k1",
      "topic": "Java 并发与线程安全",
      "points": ["线程模型与锁机制"],
      "commonPitfalls": ["只讲理论不结合业务"]
    }
  ]
}
```

### 1.3 获取岗位题库
- `GET /questions?roleId=java_backend|web_frontend`
- 响应示例
```json
{
  "roleId": "web_frontend",
  "questions": [
    {
      "id": "fe-1",
      "category": "技术知识",
      "question": "请说明 React 状态更新机制与渲染优化策略"
    }
  ]
}
```

## 2. 用户认证

### 2.1 登录
- `POST /auth/login`
- 请求体
```json
{
  "account": "string",
  "password": "string"
}
```
- 响应体
```json
{
  "token": "jwt-token",
  "refreshToken": "refresh-token",
  "userId": "u_1001"
}
```

### 2.2 注册（邮箱/手机）
- `POST /auth/register`
- 请求体
```json
{
  "method": "email | phone",
  "account": "string",
  "password": "string",
  "verifyCode": "string"
}
```
- 响应体
```json
{
  "userId": "u_1002"
}
```

## 3. 会话管理

### 3.1 获取历史会话
- `GET /conversations?roleId=java_backend|web_frontend&page=1&pageSize=20`
- 响应体
```json
{
  "total": 12,
  "list": [
    {
      "id": "conv_1",
      "title": "新面试对话",
      "roleId": "java_backend",
      "createdAt": 1710000000000,
      "updatedAt": 1710000000000
    }
  ]
}
```

### 3.2 创建会话
- `POST /conversations`
- 请求体
```json
{
  "title": "新面试对话",
  "roleId": "java_backend | web_frontend"
}
```

### 3.3 获取会话消息
- `GET /conversations/{conversationId}/messages`
- 响应体
```json
{
  "conversationId": "conv_1",
  "messages": [
    { "id": "msg_1", "role": "assistant", "content": "欢迎开始面试", "timestamp": 1710000000000 }
  ]
}
```

### 3.4 上传简历文件
- `POST /conversations/{conversationId}/resume`
- Content-Type: `multipart/form-data`
- 字段：`file`
- 响应体
```json
{
  "fileId": "file_101",
  "fileName": "resume.pdf",
  "parsedSummary": "候选人3年前端经验..."
}
```

## 4. 面试对话

### 4.1 发送消息并获取智能追问
- `POST /chat/message`
- 请求体
```json
{
  "conversationId": "conv_1",
  "roleId": "java_backend | web_frontend",
  "content": "用户回答内容"
}
```
- 响应体
```json
{
  "assistantReply": "下一轮追问内容",
  "questionId": "java-2",
  "keywords": ["并发", "幂等", "事务"]
}
```

### 4.2 语音转文本
- `POST /speech/asr`
- Content-Type: `multipart/form-data`
- 字段：`audio`
- 响应体
```json
{
  "text": "识别后的文字",
  "speechRate": 205,
  "clarityHint": 78
}
```

## 5. 面试表现分析

### 5.1 生成综合报告
- `POST /analysis/report`
- 请求体
```json
{
  "conversationId": "conv_1",
  "roleId": "java_backend | web_frontend"
}
```
- 响应体
```json
{
  "content": {
    "technicalAccuracy": 80,
    "depth": 78,
    "logic": 82,
    "roleMatch": 84
  },
  "expression": {
    "speechRate": 210,
    "clarity": 76,
    "confidence": 81
  },
  "highlights": ["回答结构化"],
  "weaknesses": ["量化指标不足"],
  "suggestions": ["补充性能指标"],
  "totalScore": 80
}
```
