import { Router, Response } from "express";
import { AuthRequest } from "../types";
import { authMiddleware } from "../middleware/auth";
import { alerts } from "../config/database";

const router = Router();

router.use(authMiddleware);

router.get("/alerts", (req: AuthRequest, res: Response) => {
  const userAlerts = alerts.filter((alert) => alert.userId === req.user!.userId);
  res.json({
    alerts: userAlerts,
    total: userAlerts.length,
  });
});

export default router;
