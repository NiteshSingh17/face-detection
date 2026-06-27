import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3001"),
  jwtSecret: process.env.JWT_SECRET || "secret",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  workerServiceUrl: process.env.WORKER_SERVICE_URL || "http://localhost:8080",
  nodeEnv: process.env.NODE_ENV || "development",
};
