import { User, Camera, Alert } from "../types";

// Mock database (temporary)
export const users: User[] = [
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

export const cameras: Camera[] = [];
export const alerts: Alert[] = [];
