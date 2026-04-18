# 用户资料管理功能 - 后端API接口定义文档

## 概述
本文档定义了用户资料管理功能所需的后端API接口。所有API请求都需要在Header中携带认证Token。

## 通用约定

### 请求头部 (Request Headers)
- `Authorization: Bearer {token}` - 用户认证token（必需）
- `Content-Type: application/json` - 对于JSON请求体（文件上传除外）

### 响应格式
成功响应：
```json
{
  "data": { ... } // 具体数据
}
```

错误响应：
```json
{
  "message": "错误描述信息"
}
```

## API接口定义

### 1. 获取用户资料
获取当前登录用户的详细信息。

**接口信息**
```
URL: /api/user/profile
Method: GET
认证: 必需
```

**请求示例**
```
GET /api/user/profile
Headers:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**响应示例 (成功 - 200 OK)**
```json
{
  "data": {
    "id": "user_1234567890",
    "email": "user@example.com",
    "phone": "13800138000",
    "nickname": "张三",
    "avatar": "https://cdn.example.com/avatars/user_1234567890.jpg",
    "createdAt": 1712800000000,
    "updatedAt": 1712800000000
  }
}
```

**响应字段说明**
- `id`: 用户唯一标识符（字符串）
- `email`: 邮箱地址（可选，字符串）
- `phone`: 手机号码（可选，字符串）
- `nickname`: 用户昵称（字符串，必需）
- `avatar`: 头像URL（可选，字符串）
- `createdAt`: 创建时间（Unix时间戳，毫秒）
- `updatedAt`: 更新时间（Unix时间戳，毫秒）

**错误响应**
- `401 Unauthorized`: Token无效、过期或未提供
- `404 Not Found`: 用户不存在

---

### 2. 更新用户资料
更新当前登录用户的资料信息。

**接口信息**
```
URL: /api/user/profile
Method: PATCH
认证: 必需
Content-Type: application/json
```

**请求示例**
```
PATCH /api/user/profile
Headers:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  Content-Type: application/json
Body:
{
  "nickname": "新昵称",
  "avatar": "https://new-avatar-url.com/image.jpg"
}
```

**请求体字段说明**
- `nickname`: 新昵称（可选，字符串，1-20个字符）
- `avatar`: 新头像URL（可选，字符串）

**注意**: 两个字段都是可选的，但至少需要提供一个字段进行更新。

**响应示例 (成功 - 200 OK)**
```json
{
  "data": {
    "id": "user_1234567890",
    "email": "user@example.com",
    "nickname": "新昵称",
    "avatar": "https://new-avatar-url.com/image.jpg",
    "updatedAt": 1712800001000
  }
}
```

**响应字段说明**
返回更新后的用户信息（部分字段）。

**错误响应**
- `400 Bad Request`: 请求数据格式错误，如昵称为空、昵称超过20字符
- `401 Unauthorized`: Token无效
- `404 Not Found`: 用户不存在

---

### 3. 上传头像
上传头像图片文件，返回可访问的URL。

**接口信息**
```
URL: /api/user/avatar
Method: POST
认证: 必需
Content-Type: multipart/form-data
```

**请求示例**
```
POST /api/user/avatar
Headers:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Body (multipart/form-data):
  avatar: [图片文件]
```

**请求体说明**
- `avatar`: 图片文件字段，支持格式：JPG、PNG、GIF
- 文件大小限制：5MB
- 建议图片尺寸：至少200×200像素，方形图片最佳

**响应示例 (成功 - 200 OK)**
```json
{
  "data": {
    "avatarUrl": "https://cdn.example.com/avatars/user_1234567890_1712800001.jpg"
  }
}
```

**响应字段说明**
- `avatarUrl`: 上传后头像的可访问URL（字符串）

**错误响应**
- `400 Bad Request`: 文件格式不支持、文件损坏
- `401 Unauthorized`: Token无效
- `413 Payload Too Large`: 文件大小超过5MB限制
- `415 Unsupported Media Type`: 文件类型不支持

---

## 认证相关接口（现有，供参考）

### 4. 用户登录
**接口信息**
```
URL: /api/auth/login
Method: POST
Content-Type: application/json
```

**请求示例**
```json
{
  "account": "user@example.com",
  "password": "password123"
}
```

**响应示例**
```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "userId": "user_1234567890"
  }
}
```

### 5. 用户注册
**接口信息**
```
URL: /api/auth/register
Method: POST
Content-Type: application/json
```

**请求示例**
```json
{
  "account": "user@example.com",
  "password": "password123",
  "verifyCode": "123456"
}
```

**响应示例**
```json
{
  "data": {
    "userId": "user_1234567890"
  }
}
```

## 前端实现说明

### 认证流程
1. 用户登录/注册成功后，前端将token存储到`localStorage`
2. 所有后续API请求自动添加`Authorization: Bearer {token}`头部
3. 页面刷新时，从`localStorage`读取token并验证有效性

### 用户资料管理流程
1. **鉴权分流**: 点击用户卡片时，检查登录状态
   - 未登录: 弹出登录/注册模态框
   - 已登录: 弹出资料编辑模态框
2. **资料编辑**: 支持头像上传和昵称修改
3. **实时同步**: 修改后立即调用API更新，成功后更新本地状态
4. **本地缓存**: 用户资料存储在React状态中，保证界面一致性

### 错误处理
- API请求失败时显示友好错误提示
- Token过期时自动跳转登录页
- 网络错误时提供重试机制

## 安全注意事项
1. Token存储在`localStorage`，需防范XSS攻击
2. 头像上传需验证文件类型和大小
3. 敏感信息（如手机号）在前端显示时应脱敏处理
4. 所有用户输入需进行合法性验证

## 扩展建议
1. 未来可添加用户个人简介、职业信息等字段
2. 支持多平台头像（微信、GitHub等第三方登录）
3. 添加头像审核机制，防止不当内容
4. 实现头像CDN加速，提升加载速度

---
*文档版本: 1.0*
*更新日期: 2026-04-11*