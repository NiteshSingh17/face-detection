import { Request, Response, NextFunction } from "express";

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error("Error:", err);
  res.status(500).json({ message: "Internal server error" });
};

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({ message: "Route not found" });
};
