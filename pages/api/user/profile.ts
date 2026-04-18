import type { NextApiRequest, NextApiResponse } from "next";
import { convertKeysToCamelCase, convertKeysToUnderscore } from "@/lib/utils";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // 只允许 GET 和 PATCH 方法
  if (req.method !== "GET" && req.method !== "PATCH") {
    res.status(405).json({ code: 405, message: "Method Not Allowed", data: null });
    return;
  }

  const nodeApiBase = process.env.NEXT_PUBLIC_NODE_API_BASE || "http://localhost:3001";

  try {
    // 转发请求到 Node.js 用户资料后端
    const nodeApiUrl = `${nodeApiBase}/api/user/profile`;
    const init: RequestInit = {
      method: req.method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    // 如果是 PATCH 请求，需要转换请求体
    if (req.method === "PATCH" && req.body) {
      const requestBody = convertKeysToUnderscore(req.body);
      init.body = JSON.stringify(requestBody);
    }

    // 复制授权头（如果存在）
    const authHeader = req.headers.authorization;
    if (authHeader) {
      (init.headers as Record<string, string>).Authorization = authHeader;
    }

    const response = await fetch(nodeApiUrl, init);
    const responseData = await response.json();

    if (!response.ok) {
      // Node.js 后端返回错误，传递错误信息
      res.status(response.status).json({
        code: response.status,
        message: responseData.message || "用户资料请求失败",
        data: null,
      });
      return;
    }

    // 转换响应数据从下划线到驼峰
    const camelResponseData = convertKeysToCamelCase(responseData);
    // 成功响应，转发转换后的 Node.js 响应
    res.status(200).json({
      code: 0,
      message: "ok",
      data: camelResponseData,
    });
    return;

  } catch (error) {
    console.error("Failed to proxy user profile request:", error);
    res.status(500).json({
      code: 500,
      message: "Internal server error",
      data: null,
    });
  }
}