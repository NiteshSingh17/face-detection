package camera

import (
    "face-detection-worker/pkg/api"
    "face-detection-worker/pkg/config"
    "face-detection-worker/pkg/detection"
    "fmt"
    "log"
    "sync"
    "time"

    "gocv.io/x/gocv"
)

type Stream struct {
    config      StreamConfig
    globalConfig *config.Config
    capture     *gocv.VideoCapture
    detector    *detection.FaceDetector
    isActive    bool
    startTime   time.Time
    lastFrame   time.Time
    fps         float64
    frameCount  int64
    mutex       sync.RWMutex
    stopChan    chan bool
    errorMsg    string
}

func NewStream(config StreamConfig, globalConfig *config.Config) *Stream {
    return &Stream{
        config:       config,
        globalConfig: globalConfig,
        stopChan:     make(chan bool, 1),
    }
}

func (s *Stream) Start() error {
    s.mutex.Lock()
    defer s.mutex.Unlock()

    // Initialize video capture
    s.capture = gocv.NewVideoCapture()
    if !s.capture.OpenVideoCapture(s.config.RTSPURL) {
        return fmt.Errorf("failed to open RTSP stream: %s", s.config.RTSPURL)
    }

    // Initialize face detector if enabled
    if s.config.DetectFaces {
        detector, err := detection.NewFaceDetector(s.globalConfig.FaceDetectionModelPath)
        if err != nil {
            log.Printf("Failed to initialize face detector: %v", err)
            s.config.DetectFaces = false
        } else {
            s.detector = detector
        }
    }

    s.isActive = true
    s.startTime = time.Now()
    s.lastFrame = time.Now()

    // Start processing goroutine
    go s.processFrames()

    // Notify backend
    if err := s.config.APIClient.NotifyStreamStatus(s.config.CameraID, true); err != nil {
        log.Printf("Failed to notify stream start: %v", err)
    }

    return nil
}

func (s *Stream) Stop() {
    s.mutex.Lock()
    defer s.mutex.Unlock()

    if !s.isActive {
        return
    }

    s.isActive = false
    
    // Send stop signal
    select {
    case s.stopChan <- true:
    default:
    }

    // Close resources
    if s.capture != nil {
        s.capture.Close()
    }

    if s.detector != nil {
        s.detector.Close()
    }

    // Notify backend
    if err := s.config.APIClient.NotifyStreamStatus(s.config.CameraID, false); err != nil {
        log.Printf("Failed to notify stream stop: %v", err)
    }
}

func (s *Stream) processFrames() {
    defer func() {
        if r := recover(); r != nil {
            log.Printf("Stream processing panic for camera %s: %v", s.config.CameraID, r)
            s.setError(fmt.Sprintf("Processing panic: %v", r))
        }
    }()

    img := gocv.NewMat()
    defer img.Close()

    frameInterval := time.Duration(1000/s.config.FPSLimit) * time.Millisecond
    ticker := time.NewTicker(frameInterval)
    defer ticker.Stop()

    statsInterval := time.NewTicker(5 * time.Second)
    defer statsInterval.Stop()

    for {
        select {
        case <-s.stopChan:
            return
            
        case <-ticker.C:
            if !s.capture.Read(&img) {
                log.Printf("Failed to read frame from camera %s", s.config.CameraID)
                s.setError("Failed to read frame")
                continue
            }

            if img.Empty() {
                continue
            }

            s.updateFrameStats()

            // Process frame for face detection
            if s.config.DetectFaces && s.detector != nil {
                detections := s.detector.DetectFaces(&img)
                
                if len(detections) > 0 {
                    // Calculate average confidence
                    var totalConfidence float64
                    for _, detection := range detections {
                        totalConfidence += detection.Confidence
                    }
                    avgConfidence := totalConfidence / float64(len(detections))

                    // Send alert if confidence threshold is met
                    if avgConfidence >= s.globalConfig.DetectionConfidenceThreshold {
                        alert := api.AlertPayload{
                            CameraID:   s.config.CameraID,
                            Detections: detections,
                            Confidence: avgConfidence,
                        }

                        if err := s.config.APIClient.SendAlert(alert); err != nil {
                            log.Printf("Failed to send alert: %v", err)
                        }
                    }
                }
            }

            // Publish frame to MediaMTX
            s.publishToMediaMTX(&img)

        case <-statsInterval.C:
            s.sendStreamStats()
        }
    }
}

func (s *Stream) publishToMediaMTX(frame *gocv.Mat) {
    // MediaMTX via RTMP/WebRTC
}

func (s *Stream) updateFrameStats() {
    s.mutex.Lock()
    defer s.mutex.Unlock()

    s.frameCount++
    s.lastFrame = time.Now()
    
    // Calculate FPS
    duration := time.Since(s.startTime).Seconds()
    if duration > 0 {
        s.fps = float64(s.frameCount) / duration
    }
}

func (s *Stream) sendStreamStats() {
    stats := api.StreamStats{
        CameraID: s.config.CameraID,
        FPS:      s.getFPS(),
        Viewers:  1, 
        Uptime:   int64(time.Since(s.startTime).Seconds()),
    }

    if err := s.config.APIClient.SendStreamStats(stats); err != nil {
        log.Printf("Failed to send stream stats: %v", err)
    }
}

func (s *Stream) GetStatus() StreamStatus {
    s.mutex.RLock()
    defer s.mutex.RUnlock()

    return StreamStatus{
        CameraID:  s.config.CameraID,
        IsActive:  s.isActive,
        FPS:       s.fps,
        Uptime:    int64(time.Since(s.startTime).Seconds()),
        LastFrame: s.lastFrame,
        Error:     s.errorMsg,
    }
}

func (s *Stream) IsActive() bool {
    s.mutex.RLock()
    defer s.mutex.RUnlock()
    return s.isActive
}

func (s *Stream) getFPS() float64 {
    s.mutex.RLock()
    defer s.mutex.RUnlock()
    return s.fps
}

func (s *Stream) setError(msg string) {
    s.mutex.Lock()
    defer s.mutex.Unlock()
    s.errorMsg = msg
    log.Printf("Stream error for camera %s: %s", s.config.CameraID, msg)
}
