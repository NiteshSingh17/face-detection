import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";

dotenv.config();

const app = express();

// Extend the Request interface to include user property
interface AuthRequest extends Request {
  user?: {
    userId: string;
    username: string;
  };
}

// Middleware
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());

// Mock database (temporary)
const users = [
  {
    id: "1",
    username: "admin",
    password: "password",
    email: "admin@demo.com",
  },
  {
    id: "2",
    username: "demo",
    password: "demo",
    email: "demo@demo.com",
  },
  {
    id: "3",
    username: "test",
    password: "test",
    email: "test@demo.com",
  },
];

const cameras: any[] = [];
const alerts: any[] = [];

// Auth middleware
const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret"
    ) as any;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid token" });
  }
};

// Routes
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

app.get("/", (req: Request, res: Response) => {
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

app.post("/auth/login", async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "Username and password required" });
    }

    const user = users.find((u) => u.username === username);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Simple password comparison for testing (I use just for development)
    const isValid = user.password === password;

    if (!isValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET || "secret",
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/cameras", authMiddleware, (req: AuthRequest, res: Response) => {
  res.json(cameras);
});

app.post("/cameras", authMiddleware, (req: AuthRequest, res: Response) => {
  const camera = {
    id: Date.now().toString(),
    ...req.body,
    userId: req.user?.userId,
    isStreaming: false,
    createdAt: new Date().toISOString(),
  };
  cameras.push(camera);
  res.status(201).json(camera);
});

// Start camera stream
app.post(
  "/cameras/:id/start",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;

      const cameraIndex = cameras.findIndex(
        (c) => c.id === id && c.userId === req.user?.userId
      );
      if (cameraIndex === -1) {
        return res.status(404).json({ message: "Camera not found" });
      }

      const camera = cameras[cameraIndex];

      if (camera.isStreaming) {
        return res.status(400).json({ message: "Camera is already streaming" });
      }

      // Send to worker service
      try {
        const workerResponse = await fetch("http://localhost:8080/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cameraId: camera.id,
            rtspUrl: camera.rtspUrl,
            fpsLimit: 30,
          }),
        });

        if (!workerResponse.ok) {
          throw new Error("Worker service failed");
        }

        console.log("✅ Worker service started for camera:", camera.name);
      } catch (workerError) {
        console.error("⚠️ Worker service error:", workerError);
      }

      // Update camera status
      cameras[cameraIndex] = { ...camera, isStreaming: true };

      console.log(`📹 Starting stream for camera: ${camera.name}`);

      res.json({
        message: "Stream started successfully",
        camera: cameras[cameraIndex],
      });
    } catch (error) {
      console.error("Start stream error:", error);
      res.status(500).json({ message: "Failed to start stream" });
    }
  }
);

// Stop camera stream
app.post(
  "/cameras/:id/stop",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;

      // Find camera
      const cameraIndex = cameras.findIndex(
        (c) => c.id === id && c.userId === req.user?.userId
      );
      if (cameraIndex === -1) {
        return res.status(404).json({ message: "Camera not found" });
      }

      const camera = cameras[cameraIndex];

      if (!camera.isStreaming) {
        return res.status(400).json({ message: "Camera is not streaming" });
      }

      // Update camera status
      cameras[cameraIndex] = { ...camera, isStreaming: false };

      console.log(`⏹️ Stopped stream for camera: ${camera.name}`);

      res.json({
        message: "Stream stopped successfully",
        camera: cameras[cameraIndex],
      });
    } catch (error) {
      console.error("Stop stream error:", error);
      res.status(500).json({ message: "Failed to stop stream" });
    }
  }
);

app.delete(
  "/cameras/:id",
  authMiddleware,
  (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const index = cameras.findIndex(
      (c) => c.id === id && c.userId === req.user?.userId
    );

    if (index === -1) {
      return res.status(404).json({ message: "Camera not found" });
    }

    cameras.splice(index, 1);
    res.json({ message: "Camera deleted successfully" });
  }
);

app.get("/alerts", authMiddleware, (req: AuthRequest, res: Response) => {
  res.json({
    alerts: alerts.filter((alert) => alert.userId === req.user?.userId),
    total: alerts.filter((alert) => alert.userId === req.user?.userId).length,
  });
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error("Error:", err);
  res.status(500).json({ message: "Internal server error" });
});

app.use("*", (req: Request, res: Response) => {
  res.status(404).json({ message: "Route not found" });
});

const port = parseInt(process.env.PORT || "3001");

app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/health`);
  console.log(`🔐 Test login: POST ${port}/auth/login`);
});
