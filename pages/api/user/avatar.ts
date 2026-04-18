import type { NextApiRequest, NextApiResponse } from "next";

// 禁用默认的 bodyParser，以便处理 multipart/form-data
export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ code: 405, message: "Method Not Allowed", data: null });
    return;
  }

  // 由于 multipart/form-data 转发复杂，且前端 API 客户端已直接调用 Node.js 后端，
  // 此 API 路由仅用于兼容性，返回错误提示
  res.status(410).json({
    code: 410,
    message: "此 API 路由已弃用，请使用直接调用 Node.js 后端的 API 客户端",
    data: null,
  });
}