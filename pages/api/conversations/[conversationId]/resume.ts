import type { NextApiRequest, NextApiResponse } from "next";

export const config = {
  api: {
    bodyParser: false
  }
};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ code: 405, message: "Method Not Allowed", data: null });
    return;
  }
  res.status(200).json({
    code: 0,
    message: "ok",
    data: {
      fileId: `file_${Date.now()}`,
      fileName: "resume.pdf"
    }
  });
}
