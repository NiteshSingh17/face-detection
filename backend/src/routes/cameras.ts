import { Router, Response } from "express";
import { AuthRequest } from "../types";
import { authMiddleware } from "../middleware/auth";
import { CameraService } from "../services/cameraService";
import { WorkerService } from "../services/workerService";

const router = Router();

router.use(authMiddleware);

router.get("/cameras", (req: AuthRequest, res: Response) => {
  const cameras = CameraService.getCamerasByUserId(req.user!.userId);
  res.json(cameras);
});

router.post("/cameras", (req: AuthRequest, res: Response) => {
  const camera = CameraService.createCamera(req.body, req.user!.userId);
  res.status(201).json(camera);
});

router.post("/cameras/:id/start", async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const result = CameraService.findCameraByIdAndUser(id, req.user!.userId);

    if (!result) {
      return res.status(404).json({ message: "Camera not found" });
    }

    const { camera, index } = result;

    if (camera.isStreaming) {
      return res.status(400).json({ message: "Camera is already streaming" });
    }

    // Start worker service
    try {
      await WorkerService.startCameraStream(camera.id, camera.rtspUrl);
    } catch (workerError) {
      console.error("⚠️ Worker service error:", workerError);
    }

    // Update camera status
    const updatedCamera = CameraService.updateCamera(index, { isStreaming: true });

    console.log(`📹 Starting stream for camera: ${camera.name}`);

    res.json({
      message: "Stream started successfully",
      camera: updatedCamera,
    });
  } catch (error) {
    console.error("Start stream error:", error);
    res.status(500).json({ message: "Failed to start stream" });
  }
});

router.post("/cameras/:id/stop", async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const result = CameraService.findCameraByIdAndUser(id, req.user!.userId);

    if (!result) {
      return res.status(404).json({ message: "Camera not found" });
    }

    const { camera, index } = result;

    if (!camera.isStreaming) {
      return res.status(400).json({ message: "Camera is not streaming" });
    }

    // Update camera status
    const updatedCamera = CameraService.updateCamera(index, { isStreaming: false });

    console.log(`⏹️ Stopped stream for camera: ${camera.name}`);

    res.json({
      message: "Stream stopped successfully",
      camera: updatedCamera,
    });
  } catch (error) {
    console.error("Stop stream error:", error);
    res.status(500).json({ message: "Failed to stop stream" });
  }
});

router.delete("/cameras/:id", (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const result = CameraService.findCameraByIdAndUser(id, req.user!.userId);

  if (!result) {
    return res.status(404).json({ message: "Camera not found" });
  }

  CameraService.deleteCamera(result.index);
  res.json({ message: "Camera deleted successfully" });
});

export default router;
