import type { NextApiRequest, NextApiResponse } from "next";
import { knowledgeBase } from "@/data/knowledgeBase";
import { RoleId } from "@/types/interview";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const roleId = (req.query.roleId as RoleId) || "java_backend";
  const items = knowledgeBase.filter((item) => item.roleId === roleId);
  res.status(200).json({
    code: 0,
    message: "ok",
    data: {
      roleId,
      items
    }
  });
}
