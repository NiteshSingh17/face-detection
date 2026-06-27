import { Request } from "express";

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    username: string;
  };
}

export interface User {
  id: string;
  username: string;
  password: string;
  email: string;
}

export interface Camera {
  id: string;
  name: string;
  rtspUrl: string;
  userId: string;
  isStreaming: boolean;
  createdAt: string;
}

export interface Alert {
  id: string;
  userId: string;
  cameraId: string;
  message: string;
  timestamp: string;
}
