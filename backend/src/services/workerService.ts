import { config } from "../config/environment";

export class WorkerService {
  static async startCameraStream(cameraId: string, rtspUrl: string): Promise<void> {
    try {
      const response = await fetch(`${config.workerServiceUrl}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cameraId,
          rtspUrl,
          fpsLimit: 30,
        }),
      });

      if (!response.ok) {
        throw new Error("Worker service failed");
      }

      console.log("✅ Worker service started for camera:", cameraId);
    } catch (error) {
      console.error("⚠️ Worker service error:", error);
      throw error;
    }
  }
}
