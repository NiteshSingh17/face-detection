package main

import (
    "log"
    "time"
    "fmt"
    "os/exec"
    "context"
    "strings"
    
    "github.com/gin-gonic/gin"
    "github.com/gin-contrib/cors"
)

type StartStreamRequest struct {
    CameraID string `json:"cameraId"`
    RTSPURL  string `json:"rtspUrl"`
    FPSLimit int    `json:"fpsLimit"`
}

type StreamStatus struct {
    CameraID    string `json:"cameraId"`
    IsActive    bool   `json:"isActive"`
    FPS         int    `json:"fps"`
    StartTime   string `json:"startTime"`
    WebRTCURL   string `json:"webrtcUrl"`
    HLSUrl      string `json:"hlsUrl"`
}

type RTSPStream struct {
    CameraID    string
    RTSPURL     string
    IsActive    bool
    StartTime   time.Time
    Process     *exec.Cmd
    CancelFunc  context.CancelFunc
}

var activeStreams = make(map[string]*RTSPStream)

func main() {
    router := gin.Default()

    // CORS configuration
    router.Use(cors.New(cors.Config{
        AllowOrigins:     []string{"*"},
        AllowMethods:     []string{"GET", "POST", "DELETE", "PUT", "OPTIONS"},
        AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
        AllowCredentials: true,
    }))

    // Health check
    router.GET("/health", func(c *gin.Context) {
        c.JSON(200, gin.H{
            "status":         "ok",
            "service":        "rtsp-streaming-worker",
            "active_streams": len(activeStreams),
            "mediamtx_url":   "http://localhost:8889",
            "capabilities":   []string{"RTSP to MediaMTX", "Real Video Streaming", "RTSP Testing"},
        })
    })

    // Enhanced start endpoint with RTSP testing
    router.POST("/start", func(c *gin.Context) {
        var req StartStreamRequest
        if err := c.ShouldBindJSON(&req); err != nil {
            c.JSON(400, gin.H{"error": err.Error()})
            return
        }

        // Check if already streaming
        if stream, exists := activeStreams[req.CameraID]; exists && stream.IsActive {
            c.JSON(409, gin.H{"error": "Camera is already streaming"})
            return
        }

        // Skip webcam URLs (they don't work with FFmpeg)
        if strings.HasPrefix(req.RTSPURL, "webcam://") {
            log.Printf("⚠️ Webcam URLs not supported by FFmpeg worker: %s", req.RTSPURL)
            c.JSON(400, gin.H{"error": "Webcam URLs not supported. Use browser-based detection for webcam."})
            return
        }

        // Test RTSP connection first
        if strings.HasPrefix(req.RTSPURL, "rtsp://") {
            log.Printf("🔍 Testing RTSP connection: %s", req.RTSPURL)
            if err := testRTSPConnection(req.RTSPURL); err != nil {
                log.Printf("❌ RTSP test failed: %v", err)
                c.JSON(500, gin.H{
                    "error": "RTSP URL not accessible: " + err.Error(),
                    "suggestion": "Try: rtsp://wowzaec2demo.streamlock.net/vod/mp4:BigBuckBunny_115k.mp4",
                })
                return
            }
        }

        // Start FFmpeg process to relay RTSP to MediaMTX
        err := startRTSPToMediaMTX(req.CameraID, req.RTSPURL)
        if err != nil {
            log.Printf("❌ Failed to start RTSP stream: %v", err)
            c.JSON(500, gin.H{"error": "Failed to start RTSP stream: " + err.Error()})
            return
        }

        webrtcURL := fmt.Sprintf("http://localhost:8889/camera_%s/whep", req.CameraID)
        hlsUrl := fmt.Sprintf("http://localhost:8889/camera_%s/hls/index.m3u8", req.CameraID)

        log.Printf("✅ RTSP stream started for camera: %s", req.CameraID)
        log.Printf("📡 Source: %s", req.RTSPURL)
        log.Printf("🔗 WebRTC: %s", webrtcURL)
        log.Printf("📺 HLS: %s", hlsUrl)

        c.JSON(200, gin.H{
            "message":    "RTSP stream started successfully",
            "cameraId":   req.CameraID,
            "rtsp_url":   req.RTSPURL,
            "webrtc_url": webrtcURL,
            "hls_url":    hlsUrl,
            "note":       "Stream should be available in 5-10 seconds",
        })
    })

    // Stop RTSP stream
    router.POST("/stop/:cameraId", func(c *gin.Context) {
        cameraID := c.Param("cameraId")
        
        stream, exists := activeStreams[cameraID]
        if !exists {
            c.JSON(404, gin.H{"error": "Stream not found"})
            return
        }
        
        // Stop FFmpeg process
        if stream.CancelFunc != nil {
            stream.CancelFunc()
        }
        
        delete(activeStreams, cameraID)
        log.Printf("⏹️ Stopped RTSP stream for camera: %s", cameraID)

        c.JSON(200, gin.H{
            "message":  "RTSP stream stopped successfully",
            "cameraId": cameraID,
        })
    })

    // Get stream status
    router.GET("/status/:cameraId", func(c *gin.Context) {
        cameraID := c.Param("cameraId")
        
        stream, exists := activeStreams[cameraID]
        if !exists {
            c.JSON(404, gin.H{"error": "Stream not found"})
            return
        }

        uptime := int(time.Since(stream.StartTime).Seconds())
        
        c.JSON(200, gin.H{
            "cameraId":     cameraID,
            "isActive":     stream.IsActive,
            "fps":          30,
            "webrtc_url":   fmt.Sprintf("http://localhost:8889/camera_%s/whep", cameraID),
            "hls_url":      fmt.Sprintf("http://localhost:8889/camera_%s/hls/index.m3u8", cameraID),
            "startTime":    stream.StartTime.Format(time.RFC3339),
            "uptime":       uptime,
            "rtsp_url":     stream.RTSPURL,
        })
    })

    // List all active streams
    router.GET("/streams", func(c *gin.Context) {
        var streams []StreamStatus
        
        for _, stream := range activeStreams {
            status := StreamStatus{
                CameraID:    stream.CameraID,
                IsActive:    stream.IsActive,
                FPS:         30,
                StartTime:   stream.StartTime.Format(time.RFC3339),
                WebRTCURL:   fmt.Sprintf("http://localhost:8889/camera_%s/whep", stream.CameraID),
                HLSUrl:      fmt.Sprintf("http://localhost:8889/camera_%s/hls/index.m3u8", stream.CameraID),
            }
            streams = append(streams, status)
        }
        
        c.JSON(200, gin.H{
            "streams": streams,
            "count":   len(streams),
        })
    })

    // New endpoint to test RTSP URLs
    router.POST("/test-rtsp", func(c *gin.Context) {
        var req struct {
            RTSPURL string `json:"rtspUrl"`
        }
        
        if err := c.ShouldBindJSON(&req); err != nil {
            c.JSON(400, gin.H{"error": "Invalid request"})
            return
        }

        log.Printf("🔍 Testing RTSP URL: %s", req.RTSPURL)
        
        if err := testRTSPConnection(req.RTSPURL); err != nil {
            log.Printf("❌ RTSP test failed: %v", err)
            c.JSON(200, gin.H{
                "accessible": false,
                "error":      err.Error(),
                "suggestion": "Try a working test URL like: rtsp://wowzaec2demo.streamlock.net/vod/mp4:BigBuckBunny_115k.mp4",
            })
            return
        }

        log.Printf("✅ RTSP test successful: %s", req.RTSPURL)
        c.JSON(200, gin.H{
            "accessible": true,
            "message":    "RTSP URL is accessible and ready for streaming",
            "url":        req.RTSPURL,
        })
    })

    log.Println("🚀 RTSP Streaming Worker starting on :8080")
    log.Println("📡 MediaMTX integration: http://localhost:8889")
    log.Println("🎯 Ready for real RTSP streaming")
    log.Println("🔍 Test endpoint: POST /test-rtsp")
    router.Run(":8080")
}

// Test RTSP URL connectivity
func testRTSPConnection(rtspURL string) error {
    ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
    defer cancel()
    
    log.Printf("🔄 Running RTSP connectivity test...")
    
    // Test with ffprobe first
    cmd := exec.CommandContext(ctx,
        "ffprobe",
        "-rtsp_transport", "tcp",
        "-i", rtspURL,
        "-v", "quiet",
        "-select_streams", "v:0",
        "-show_entries", "stream=width,height,codec_name",
        "-of", "csv=p=0",
    )
    
    output, err := cmd.CombinedOutput()
    if err != nil {
        return fmt.Errorf("RTSP URL not accessible - %v (output: %s)", err, string(output))
    }
    
    log.Printf("✅ RTSP URL test successful: %s", rtspURL)
    log.Printf("📊 Stream info: %s", strings.TrimSpace(string(output)))
    return nil
}

// Enhanced RTSP to MediaMTX relay with better error handling
func startRTSPToMediaMTX(cameraID, rtspURL string) error {
    // Create context for cancellation
    ctx, cancel := context.WithCancel(context.Background())
    
    // MediaMTX publish endpoint
    publishURL := fmt.Sprintf("rtmp://localhost:1935/camera_%s", cameraID)
    
    // Enhanced FFmpeg command with better compatibility
    args := []string{
        "-rtsp_transport", "tcp",           // Use TCP for RTSP (more reliable)
        "-i", rtspURL,                      // Input RTSP stream
        "-c:v", "libx264",                  // Re-encode video (more compatible)
        "-preset", "ultrafast",             // Fast encoding
        "-tune", "zerolatency",             // Low latency
        "-g", "30",                         // Keyframe interval
        "-c:a", "aac",                      // Audio codec
        "-ar", "44100",                     // Audio sample rate
        "-f", "flv",                        // Output format for RTMP
        "-reconnect", "1",                  // Auto-reconnect on failure
        "-reconnect_streamed", "1",         // Reconnect for streamed content
        "-reconnect_delay_max", "2",        // Max reconnect delay
        "-loglevel", "error",               // Reduce log verbosity
        publishURL,                         // Output to MediaMTX
    }

    cmd := exec.CommandContext(ctx, "ffmpeg", args...)
    
    // Create stream record
    stream := &RTSPStream{
        CameraID:   cameraID,
        RTSPURL:    rtspURL,
        IsActive:   true,
        StartTime:  time.Now(),
        Process:    cmd,
        CancelFunc: cancel,
    }
    
    activeStreams[cameraID] = stream
    
    // Start FFmpeg process
    go func() {
        log.Printf("🔄 Starting FFmpeg relay: %s -> MediaMTX", rtspURL)
        log.Printf("📝 FFmpeg command: ffmpeg %s", strings.Join(args, " "))
        
        // Enable FFmpeg output for debugging
        output, err := cmd.CombinedOutput()
        if err != nil {
            if !strings.Contains(err.Error(), "context canceled") {
                log.Printf("❌ FFmpeg error for camera %s: %v", cameraID, err)
                log.Printf("📝 FFmpeg output: %s", string(output))
                log.Printf("💡 Suggestion: Check if MediaMTX is running and RTSP URL is accessible")
            }
        } else {
            log.Printf("✅ FFmpeg completed successfully for camera: %s", cameraID)
        }
        
        // Cleanup when FFmpeg exits
        if stream, exists := activeStreams[cameraID]; exists {
            stream.IsActive = false
        }
        
        log.Printf("🛑 FFmpeg relay stopped for camera: %s", cameraID)
    }()
    
    // Wait for FFmpeg to establish connection
    log.Printf("⏳ Waiting for FFmpeg to establish connection...")
    time.Sleep(8 * time.Second)
    
    return nil
}
