import { cameras } from "../config/database";
import { Camera } from "../types";

export class CameraService {
  static getCamerasByUserId(userId: string): Camera[] {
    return cameras.filter(camera => camera.userId === userId);
  }

  static createCamera(cameraData: any, userId: string): Camera {
    const camera: Camera = {
      id: Date.now().toString(),
      ...cameraData,
      userId,
      isStreaming: false,
      createdAt: new Date().toISOString(),
    };
    cameras.push(camera);
    return camera;
  }

  static findCameraByIdAndUser(id: string, userId: string): { camera: Camera; index: number } | null {
    const index = cameras.findIndex(
      (c) => c.id === id && c.userId === userId
    );
    
    if (index === -1) {
      return null;
    }

    return { camera: cameras[index], index };
  }

  static updateCamera(index: number, updates: Partial<Camera>): Camera {
    cameras[index] = { ...cameras[index], ...updates };
    return cameras[index];
  }

  static deleteCamera(index: number): void {
    cameras.splice(index, 1);
  }
}
