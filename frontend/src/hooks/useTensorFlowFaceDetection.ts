import { useRef, useCallback } from "react";
import * as tf from "@tensorflow/tfjs";
import "@tensorflow/tfjs-backend-webgl";
import * as blazeface from "@tensorflow-models/blazeface";

export const useTensorFlowFaceDetection = () => {
  const modelRef = useRef<blazeface.BlazeFaceModel | null>(null);
  const isLoadingRef = useRef(false);

  const loadModel = useCallback(async () => {
    if (modelRef.current || isLoadingRef.current) {
      return modelRef.current;
    }

    isLoadingRef.current = true;

    try {
      console.log("🧠 Loading TensorFlow BlazeFace model...");

      // Wait for TensorFlow to be ready
      await tf.ready();

      // Load the BlazeFace model
      const model = await blazeface.load();
      modelRef.current = model;

      console.log("✅ TensorFlow BlazeFace model loaded successfully");
      return model;
    } catch (error) {
      console.error("❌ Failed to load TensorFlow model:", error);
      throw error;
    } finally {
      isLoadingRef.current = false;
    }
  }, []);

  const detectFaces = useCallback(
    async (videoElement: HTMLVideoElement) => {
      try {
        const model = await loadModel();
        if (!model) {
          throw new Error("Model not loaded");
        }

        // Make predictions
        const predictions = await model.estimateFaces(videoElement, false);

        const detections = predictions.map(async (prediction) => {
          let x1: number, y1: number, x2: number, y2: number;

          // Convert topLeft and bottomRight to numbers
          if (Array.isArray(prediction.topLeft)) {
            x1 = prediction.topLeft[0];
            y1 = prediction.topLeft[1];
          } else {
            const topLeftArray = await (prediction.topLeft as tf.Tensor1D).data();
            x1 = topLeftArray[0];
            y1 = topLeftArray[1];
          }

          if (Array.isArray(prediction.bottomRight)) {
            x2 = prediction.bottomRight[0];
            y2 = prediction.bottomRight[1];
          } else {
            const bottomRightArray = await (prediction.bottomRight as tf.Tensor1D).data();
            x2 = bottomRightArray[0];
            y2 = bottomRightArray[1];
          }

          return {
            x: (x1 / videoElement.videoWidth) * 100,
            y: (y1 / videoElement.videoHeight) * 100,
            width: ((x2 - x1) / videoElement.videoWidth) * 100,
            height: ((y2 - y1) / videoElement.videoHeight) * 100,
            confidence: Array.isArray(prediction.probability)
              ? prediction.probability[0]
              : prediction.probability || 0.9,
          };
        });

        return detections;
      } catch (error) {
        console.error("❌ TensorFlow face detection error:", error);
        return [];
      }
    },
    [loadModel]
  );

  return {
    detectFaces,
    loadModel,
  };
};
