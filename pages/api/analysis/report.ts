import type { NextApiRequest, NextApiResponse } from "next";
import { generateReport } from "@/lib/interviewEngine";
import { RoleId } from "@/types/interview";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ code: 405, message: "Method Not Allowed", data: null });
    return;
  }
  const body = req.body || {};
  const roleId = (body.roleId as RoleId) || "java_backend";
  const report = generateReport(roleId, []);
  res.status(200).json({
    code: 0,
    message: "ok",
    data: report
  });
}
