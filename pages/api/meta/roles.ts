import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(_: NextApiRequest, res: NextApiResponse) {
  res.status(200).json({
    code: 0,
    message: "ok",
    data: {
      list: [
        { id: "java_backend", name: "Java后端工程师" },
        { id: "web_frontend", name: "Web前端工程师" }
      ]
    }
  });
}
