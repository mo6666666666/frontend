import type { NextApiRequest, NextApiResponse } from "next";
import { convertKeysToCamelCase, convertKeysToUnderscore } from "@/lib/utils";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ code: 405, message: "Method Not Allowed", data: null });
    return;
  }

  const fastapiBase = process.env.FASTAPI_BASE || "http://localhost:8080";

  try {
    // 转换请求体从驼峰到下划线
    const requestBody = convertKeysToUnderscore(req.body);

    const response = await fetch(`${fastapiBase}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const responseData = await response.json();

    const backendCode = typeof responseData?.code === "number" ? responseData.code : null;
    if (!response.ok || (backendCode !== null && backendCode !== 0)) {
      const httpStatus =
        typeof backendCode === "number" && backendCode >= 100 && backendCode < 600
          ? backendCode
          : response.status || 400;
      res.status(httpStatus).json({
        code: backendCode ?? httpStatus,
        message: responseData?.message || "Registration failed",
        data: null,
      });
      return;
    }

    const data = convertKeysToCamelCase(responseData?.data ?? null);
    res.status(200).json({ code: 0, message: "ok", data });
  } catch (error) {
    console.error("Failed to proxy registration request:", error);
    res.status(500).json({
      code: 500,
      message: "Internal server error",
      data: null,
    });
  }
}
