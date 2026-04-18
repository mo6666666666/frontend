import type { NextApiRequest, NextApiResponse } from "next";
import { questionBank } from "@/data/questionBank";
import { RoleId } from "@/types/interview";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const roleId = (req.query.roleId as RoleId) || "java_backend";
  const questions = questionBank
    .filter((item) => item.roleId === roleId)
    .map(({ id, category, question }) => ({ id, category, question }));
  res.status(200).json({
    code: 0,
    message: "ok",
    data: {
      roleId,
      questions
    }
  });
}
