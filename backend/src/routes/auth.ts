import { Router, Request, Response } from "express";
import { AuthService } from "../services/authService";

const router = Router();

router.post("/auth/login", async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    const result = await AuthService.login(username, password);
    res.json(result);
  } catch (error: any) {
    console.error("Login error:", error);
    if (error.message.includes("required") || error.message.includes("credentials")) {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
