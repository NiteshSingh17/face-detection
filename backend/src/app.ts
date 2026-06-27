import express from "express";
import { config } from "./config/environment";
import { corsMiddleware } from "./middleware/cors";
import { errorHandler, notFoundHandler } from "./middleware/error";

// Route imports
import healthRoutes from "./routes/health";
import authRoutes from "./routes/auth";
import cameraRoutes from "./routes/cameras";
import alertRoutes from "./routes/alerts";

const app = express();

// Middleware
app.use(corsMiddleware);
app.use(express.json());

// Routes
app.use(healthRoutes);
app.use(authRoutes);
app.use(cameraRoutes);
app.use(alertRoutes);

// Error handling
app.use(errorHandler);
app.use("*", notFoundHandler);

const port = config.port;

app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/health`);
  console.log(`🔐 Test login: POST ${port}/auth/login`);
});

export default app;
