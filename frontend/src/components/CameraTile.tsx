import React, { useRef, useEffect, useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Badge,
  Chip,
} from "@mui/material";
import {
  PlayArrow,
  Stop,
  MoreVert,
  Delete,
  Edit,
  Videocam,
  VideocamOff,
} from "@mui/icons-material";
import { Camera } from "../types";
import { useTensorFlowFaceDetection } from "../hooks/useTensorFlowFaceDetection";

interface CameraTileProps {
  camera: Camera;
  onStart: () => void;
  onStop: () => void;
  onDelete: () => void;
}

interface StreamInfo {
  webrtc_url?: string;
  hls_url?: string;
  cameraId: string;
  isActive: boolean;
}

const CameraTile: React.FC<CameraTileProps> = ({
  camera,
  onStart,
  onStop,
  onDelete,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionIntervalRef = useRef<number | null>(null);

  const isWebcam = camera.rtspUrl?.startsWith("webcam://");
  const isRTSP = camera.rtspUrl?.startsWith("rtsp://");

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [currentFaceCount, setCurrentFaceCount] = useState(0);
  const [faceOverlays, setFaceOverlays] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [lastDetectionTime, setLastDetectionTime] = useState<number>(0);
  const [streamInfo, setStreamInfo] = useState<StreamInfo | null>(null);
  const [hasSetupRTSP, setHasSetupRTSP] = useState(false);

  // Use TensorFlow face detection
  const { detectFaces, loadModel } = useTensorFlowFaceDetection();

  // Add this new ref (don't redeclare videoRef)
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Add fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      const fsElement =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement;

      setIsFullscreen(!!fsElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "mozfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "MSFullscreenChange",
        handleFullscreenChange
      );
    };
  }, []);

  // Add fullscreen toggle function
  const toggleFullscreen = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const container = containerRef.current;
    const video = videoRef.current;

    if (!container || !video) {
      console.error("Container or video ref not found");
      return;
    }

    try {
      const fsElement =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement;

      if (fsElement) {
        // Exit fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
      } else {
        // Enter fullscreen - use proper typing
        let element: HTMLElement = container;

        // iOS Safari special handling
        if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
          element = video;
          if ((video as any).webkitEnterFullscreen) {
            (video as any).webkitEnterFullscreen();
            return;
          }
        }

        // Standard fullscreen API with fallbacks
        if (element.requestFullscreen) {
          await element.requestFullscreen();
        } else if ((element as any).webkitRequestFullscreen) {
          await (element as any).webkitRequestFullscreen();
        }
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }, []);

  // Load TensorFlow model on component mount
  useEffect(() => {
    const initializeModel = async () => {
      try {
        await loadModel();
        setIsModelLoaded(true);
      } catch (error) {
        console.error("Failed to load face detection model:", error);
        setIsModelLoaded(false);
      }
    };

    initializeModel();
  }, [loadModel]);

  // TensorFlow-based face detection
  const runFaceDetection = useCallback(async () => {
    if (!videoRef.current || !camera.detectFaces || !isModelLoaded) return;

    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) return;

    try {
      const detections = await detectFaces(video);

      setCurrentFaceCount(detections.length);
      setFaceOverlays(detections);
      setLastDetectionTime(Date.now());

      if (detections.length > 0) {
        console.log(`🎯 TensorFlow detected ${detections.length} face(s)`);
      }
    } catch (error) {
      console.error("Face detection error:", error);
    }
  }, [detectFaces, camera.detectFaces, isModelLoaded]);

  // Clear face data if no recent detections (person left)
  useEffect(() => {
    const clearOldDetections = setInterval(() => {
      const now = Date.now();
      const timeSinceLastDetection = now - lastDetectionTime;

      if (timeSinceLastDetection > 5000 && lastDetectionTime > 0) {
        setCurrentFaceCount(0);
        setFaceOverlays([]);
        console.log("Clearing face data - no recent detections");
      }
    }, 1000);

    return () => clearInterval(clearOldDetections);
  }, [lastDetectionTime]);

  // Start webcam stream
  const startWebcamStream = useCallback(async () => {
    try {
      const constraints = {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;

        await videoRef.current.play();
        setIsProcessing(true);

        // Start TensorFlow detection every 1 second
        if (camera.detectFaces && isModelLoaded) {
          detectionIntervalRef.current = window.setInterval(
            runFaceDetection,
            1000
          );
        }
      }
    } catch (error) {
      console.error("Error accessing webcam:", error);
      alert("Could not access camera. Please check permissions.");
    }
  }, [runFaceDetection, camera.detectFaces, isModelLoaded]);

  // Stop webcam stream
  const stopWebcamStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    setIsProcessing(false);
    setFaceOverlays([]);
    setCurrentFaceCount(0);
    setLastDetectionTime(0);
  }, []);

  const setupRTSPPlayer = useCallback(async () => {
    if (!isRTSP || !videoRef.current || hasSetupRTSP) return;

    setHasSetupRTSP(true);

    try {
      console.log(`🔄 Setting up RTSP player for camera ${camera.id}`);

      // Wait for FFmpeg and MediaMTX to be ready
      setTimeout(async () => {
        try {
          const response = await fetch(
            `http://localhost:8080/status/${camera.id}`
          );
          if (response.ok) {
            const info = await response.json();
            setStreamInfo(info);
            console.log("📡 Stream info received:", info);

            // HLS
            if (info.hls_url) {
              console.log("🔄 Attempting HLS connection...");
              console.log("📺 HLS URL:", info.hls_url);

              try {
                await setupHLSPlayer(info.hls_url);
                console.log("✅ HLS connection successful!");
              } catch (hlsError) {
                console.error("❌ HLS failed:", hlsError);

                // Fallback to WebRTC
                if (info.webrtc_url) {
                  console.log("🔄 Trying WebRTC fallback...");
                  await setupWebRTCPlayer(info.webrtc_url);
                }
              }
            }
          } else {
            console.error("❌ Failed to get stream status:", response.status);
          }
        } catch (error) {
          console.error("❌ Stream setup error:", error);
        }
      }, 15000);
    } catch (error) {
      console.error("❌ Failed to setup RTSP player:", error);
    }
  }, [camera.id, isRTSP, hasSetupRTSP]);

  const setupHLSPlayer = useCallback(async (hlsUrl: string) => {
    if (!videoRef.current) return;

    console.log("🔄 Setting up HLS player:", hlsUrl);

    try {
      // Check if HLS URL is accessible first
      const testResponse = await fetch(hlsUrl, { method: "HEAD" });
      if (!testResponse.ok) {
        throw new Error(`HLS URL not accessible: ${testResponse.status}`);
      }

      if (videoRef.current.canPlayType("application/vnd.apple.mpegurl")) {
        // Native HLS support (Safari)
        console.log("🍎 Using native HLS playback");
        videoRef.current.src = hlsUrl;
        await videoRef.current.play();
        console.log("✅ Native HLS playback started");
      } else {
        // Use HLS.js for other browsers
        console.log("🔧 Using HLS.js for playback");
        const Hls = (await import("hls.js")).default;

        if (Hls.isSupported()) {
          const hls = new Hls({
            debug: false,
            enableWorker: true,
          });

          hls.loadSource(hlsUrl);
          hls.attachMedia(videoRef.current);

          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            console.log("✅ HLS manifest loaded, starting playback");
            videoRef.current?.play();
          });

          hls.on(Hls.Events.ERROR, (event, data) => {
            console.error("❌ HLS error:", event, data);
            if (data.fatal) {
              throw new Error(`Fatal HLS error: ${data.type}`);
            }
          });

          // Store hls instance for cleanup
          (videoRef.current as any).hlsInstance = hls;

          console.log("✅ HLS.js setup complete");
        } else {
          throw new Error("HLS.js not supported in this browser");
        }
      }
    } catch (error) {
      console.error("❌ HLS setup failed:", error);
      throw error;
    }
  }, []);

  // Enable the WebRTC player functions
  const setupWebRTCPlayer = useCallback(async (webrtcUrl: string) => {
    if (!videoRef.current) return;

    try {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });

      pc.ontrack = (event) => {
        if (videoRef.current) {
          videoRef.current.srcObject = event.streams[0];
          videoRef.current.play();
          console.log("✅ WebRTC video stream connected!");
        }
      };

      // Create offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Send to MediaMTX WHEP endpoint
      const response = await fetch(webrtcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/sdp" },
        body: offer.sdp,
      });

      if (response.ok) {
        const answer = await response.text();
        await pc.setRemoteDescription({
          type: "answer",
          sdp: answer,
        });
        console.log("✅ WebRTC connection established");
      }
    } catch (error) {
      console.error("WebRTC setup failed:", error);
    }
  }, []);

  //  Single useEffect for streaming toggle
  useEffect(() => {
    if (camera.isStreaming) {
      if (isWebcam) {
        startWebcamStream();
      } else if (isRTSP && !hasSetupRTSP) {
        setupRTSPPlayer();
      }
    } else {
      // Reset everything when stopping
      if (isWebcam) {
        stopWebcamStream();
      }
      setHasSetupRTSP(false);
      setStreamInfo(null);
    }

    // Cleanup on unmount
    return () => {
      if (isWebcam) {
        stopWebcamStream();
      }
    };
  }, [
    camera.isStreaming,
    isWebcam,
    isRTSP,
    hasSetupRTSP,
    startWebcamStream,
    stopWebcamStream,
    setupRTSPPlayer,
  ]);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  return (
    <Card>
      <CardContent sx={{ pb: 1 }}>
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="flex-start"
          mb={2}
        >
          <Box>
            <Typography variant="h6" component="div" noWrap>
              {camera.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {isWebcam
                ? "Webcam"
                : isRTSP
                ? "IP Camera"
                : camera.location || "Unknown"}
            </Typography>
          </Box>
          <Box>
            <Badge
              badgeContent={currentFaceCount}
              color="success"
              sx={{ mr: 1 }}
            >
              <IconButton
                size="small"
                onClick={handleMenuOpen}
                aria-label="camera options"
              >
                <MoreVert />
              </IconButton>
            </Badge>
          </Box>
        </Box>

        <Box
          ref={containerRef} // Add the container ref
          className="video-container"
          sx={{
            position: "relative",
            mb: 2,
            cursor: camera.isStreaming
              ? isFullscreen
                ? "zoom-out"
                : "zoom-in"
              : "default",
            // Fullscreen styles
            "&:fullscreen": {
              bgcolor: "black",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            },
            "&:-webkit-full-screen": {
              bgcolor: "black",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            },
            "&:fullscreen .video-stream": {
              width: "100vw !important",
              height: "100vh !important",
              objectFit: "contain",
            },
            "&:-webkit-full-screen .video-stream": {
              width: "100vw !important",
              height: "100vh !important",
              objectFit: "contain",
            },
          }}
        >
          {camera.isStreaming ? (
            <>
              {/* UNIFIED Video Display - works for both webcam and RTSP */}
              <video
                ref={videoRef}
                className="video-stream"
                muted
                playsInline
                autoPlay
                controls={isRTSP}
                onClick={toggleFullscreen}
                style={{
                  width: "100%",
                  height: "200px",
                  objectFit: "cover",
                  backgroundColor: "#000",
                }}
              />

              {/* Status overlay for RTSP */}
              {isRTSP && (
                <Chip
                  label={streamInfo ? "RTSP Live" : "Starting..."}
                  color={streamInfo ? "success" : "warning"}
                  size="small"
                  sx={{
                    position: "absolute",
                    top: 8,
                    left: 8,
                  }}
                />
              )}

              {/* Face detection overlays (only for webcam) */}
              {isWebcam &&
                faceOverlays.map((face, index) => (
                  <Box
                    key={index}
                    className="face-overlay"
                    sx={{
                      position: "absolute",
                      left: `${face.x}%`,
                      top: `${face.y}%`,
                      width: `${face.width}%`,
                      height: `${face.height}%`,
                      border: "3px solid #00ff00",
                      background: "rgba(0, 255, 0, 0.1)",
                    }}
                  />
                ))}

              {/* Face count display (only for webcam) */}
              {isWebcam && currentFaceCount > 0 && (
                <Chip
                  label={`${currentFaceCount} person${
                    currentFaceCount !== 1 ? "s" : ""
                  } detected`}
                  color="success"
                  size="small"
                  sx={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                  }}
                />
              )}

              {/* TensorFlow status (only for webcam) */}
              {isWebcam && isProcessing && !isModelLoaded && (
                <Chip
                  label={
                    isModelLoaded ? "TensorFlow Active" : "Loading Model..."
                  }
                  color={isModelLoaded ? "primary" : "warning"}
                  size="small"
                  sx={{
                    position: "absolute",
                    top: currentFaceCount > 0 ? 40 : 8,
                    right: 8,
                  }}
                />
              )}
            </>
          ) : (
            <Box
              display="flex"
              alignItems="center"
              justifyContent="center"
              sx={{
                width: "100%",
                height: "200px",
                bgcolor: "grey.900",
                color: "grey.500",
              }}
            >
              <VideocamOff sx={{ fontSize: 48 }} />
            </Box>
          )}
        </Box>

        <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
          <Chip
            icon={camera.isStreaming ? <Videocam /> : <VideocamOff />}
            label={camera.isStreaming ? "Streaming" : "Offline"}
            color={camera.isStreaming ? "success" : "default"}
            size="small"
          />

          {isWebcam && (
            <>
              {/* <Chip
                label={camera.detectFaces ? "AI Detection ON" : "Detection OFF"}
                color={camera.detectFaces ? "primary" : "default"}
                size="small"
              /> */}
              <Chip label="Webcam" color="secondary" size="small" />
            </>
          )}

          {isRTSP && (
            <>
              <Chip label="RTSP Camera" color="warning" size="small" />
              <Chip
                label={streamInfo ? "Registered" : "Setup Pending"}
                color={streamInfo ? "success" : "default"}
                size="small"
              />
            </>
          )}
        </Box>
      </CardContent>

      <CardActions>
        <Button
          size="small"
          startIcon={camera.isStreaming ? <Stop /> : <PlayArrow />}
          onClick={camera.isStreaming ? onStop : onStart}
          variant={camera.isStreaming ? "outlined" : "contained"}
          disabled={isWebcam && !isModelLoaded && camera.detectFaces}
        >
          {camera.isStreaming ? "Stop" : "Start"}
        </Button>
      </CardActions>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem
          onClick={() => {
            handleMenuClose();
            onDelete();
          }}
        >
          <Delete sx={{ mr: 1 }} /> Delete
        </MenuItem>
      </Menu>
    </Card>
  );
};

export default CameraTile;
