import { useState, useEffect, useRef } from "react";
import { Camera, CreateCameraRequest } from "../types";
import { api } from "../services/api";

export const useCameras = () => {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const addingCameraRef = useRef<string | null>(null);

  const loadCameras = async () => {
    setLoading(true);
    setError("");

    try {
      const fetchedCameras = await api.getCameras();
      setCameras(fetchedCameras);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cameras");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCameras();
  }, []);

  const addCamera = async (cameraData: CreateCameraRequest): Promise<Camera> => {
    const cameraKey = `${cameraData.name}-${cameraData.rtspUrl}`;
    
    if (addingCameraRef.current === cameraKey) {
      console.log('🛑 Camera add already in progress, skipping duplicate');
      return cameras.find(c => c.name === cameraData.name) || {} as Camera;
    }

    // Check if camera already exists
    const existingCamera = cameras.find(
      c => c.name === cameraData.name && c.rtspUrl === cameraData.rtspUrl
    );
    
    if (existingCamera) {
      console.log('📹 Camera already exists:', cameraData.name);
      return existingCamera;
    }

    addingCameraRef.current = cameraKey;

    try {
      console.log('🔄 Creating camera:', cameraData.name);
      const newCamera = await api.createCamera(cameraData);

      // Check if already added
      setCameras((prev) => {
        const alreadyExists = prev.some(c => c.id === newCamera.id);
        if (alreadyExists) {
          console.log('🛑 Camera already in list, skipping duplicate');
          return prev;
        }
        console.log('✅ Adding camera to list:', newCamera.name);
        return [...prev, newCamera];
      });

      return newCamera;
    } catch (error) {
      console.error("❌ Failed to create camera:", error);
      throw error;
    } finally {
      addingCameraRef.current = null;
    }
  };

  const startStream = async (cameraId: string) => {
    try {
      await api.startStream(cameraId);
      setCameras((prev) =>
        prev.map((camera) =>
          camera.id === cameraId ? { ...camera, isStreaming: true } : camera
        )
      );
    } catch (error) {
      console.error("Failed to start stream:", error);
      throw error;
    }
  };

  const stopStream = async (cameraId: string) => {
    try {
      await api.stopStream(cameraId);
      setCameras((prev) =>
        prev.map((camera) =>
          camera.id === cameraId ? { ...camera, isStreaming: false } : camera
        )
      );
    } catch (error) {
      console.error("Failed to stop stream:", error);
      throw error;
    }
  };

  const deleteCamera = async (cameraId: string) => {
    if (window.confirm("Are you sure you want to delete this camera?")) {
      try {
        await api.deleteCamera(cameraId);
        setCameras((prev) => prev.filter((camera) => camera.id !== cameraId));
      } catch (error) {
        console.error("Failed to delete camera:", error);
        throw error;
      }
    }
  };

  const refresh = () => {
    loadCameras();
  };

  return {
    cameras,
    loading,
    error,
    addCamera,
    startStream,
    stopStream,
    deleteCamera,
    refresh,
  };
};
