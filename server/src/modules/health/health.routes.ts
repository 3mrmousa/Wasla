import { Router } from "express";
import { Request, Response } from "express";

export const healthRouter = Router();

healthRouter.get("/", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok", engine: "Prisma 8", socket: "ready" });
});
