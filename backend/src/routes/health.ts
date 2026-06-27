import { Router, Request, Response } from "express";

const router = Router();

router.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

router.get("/", (req: Request, res: Response) => {
  res.json({
    message: "Face Detection Dashboard API",
    version: "1.0.0",
    endpoints: {
      health: "/health",
      auth: "/auth/login",
      cameras: "/cameras",
      alerts: "/alerts",
    },
  });
});

export default router;
