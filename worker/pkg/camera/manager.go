package camera

import (
    "face-detection-worker/pkg/config"
    "face-detection-worker/pkg/api"
    "fmt"
    "log"
    "sync"
    "time"
)

type Manager struct {
    config     *config.Config
    streams    map[string]*Stream
    mutex      sync.RWMutex
}

type StreamConfig struct {
    CameraID    string
    RTSPURL     string
    FPSLimit    int
    DetectFaces bool
    APIClient   *api.Client
    MediaMTXURL string
}

type StreamStatus struct {
    CameraID    string    `json:"cameraId"`
    IsActive    bool      `json:"isActive"`
    FPS         float64   `json:"fps"`
    Uptime      int64     `json:"uptime"`
    LastFrame   time.Time `json:"lastFrame"`
    Error       string    `json:"error,omitempty"`
}

func NewManager(cfg *config.Config) *Manager {
    return &Manager{
        config:  cfg,
        streams: make(map[string]*Stream),
    }
}

func (m *Manager) StartStream(config StreamConfig) error {
    m.mutex.Lock()
    defer m.mutex.Unlock()

    // Check if already streaming
    if _, exists := m.streams[config.CameraID]; exists {
        return fmt.Errorf("camera %s is already streaming", config.CameraID)
    }

    // Check concurrent stream limit
    if len(m.streams) >= m.config.MaxConcurrentStreams {
        return fmt.Errorf("maximum concurrent streams reached (%d)", m.config.MaxConcurrentStreams)
    }

    // Create and start new stream
    stream := NewStream(config, m.config)
    
    err := stream.Start()
    if err != nil {
        return fmt.Errorf("failed to start stream: %w", err)
    }

    m.streams[config.CameraID] = stream
    log.Printf("Started stream for camera %s", config.CameraID)

    return nil
}

func (m *Manager) StopStream(cameraID string) error {
    m.mutex.Lock()
    defer m.mutex.Unlock()

    stream, exists := m.streams[cameraID]
    if !exists {
        return fmt.Errorf("camera %s is not streaming", cameraID)
    }

    stream.Stop()
    delete(m.streams, cameraID)
    log.Printf("Stopped stream for camera %s", cameraID)

    return nil
}

func (m *Manager) StopAll() {
    m.mutex.Lock()
    defer m.mutex.Unlock()

    for cameraID, stream := range m.streams {
        stream.Stop()
        log.Printf("Stopped stream for camera %s", cameraID)
    }

    m.streams = make(map[string]*Stream)
}

func (m *Manager) GetStreamStatus(cameraID string) StreamStatus {
    m.mutex.RLock()
    defer m.mutex.RUnlock()

    stream, exists := m.streams[cameraID]
    if !exists {
        return StreamStatus{
            CameraID: cameraID,
            IsActive: false,
        }
    }

    return stream.GetStatus()
}

func (m *Manager) ListActiveStreams() []StreamStatus {
    m.mutex.RLock()
    defer m.mutex.RUnlock()

    var streams []StreamStatus
    for _, stream := range m.streams {
        streams = append(streams, stream.GetStatus())
    }

    return streams
}

func (m *Manager) GetActiveCount() int {
    m.mutex.RLock()
    defer m.mutex.RUnlock()

    return len(m.streams)
}

// Cleanup inactive streams
func (m *Manager) cleanupInactiveStreams() {
    m.mutex.Lock()
    defer m.mutex.Unlock()

    for cameraID, stream := range m.streams {
        if !stream.IsActive() {
            log.Printf("Cleaning up inactive stream for camera %s", cameraID)
            stream.Stop()
            delete(m.streams, cameraID)
        }
    }
}

// Start cleanup routine
func (m *Manager) StartCleanupRoutine() {
    ticker := time.NewTicker(30 * time.Second)
    go func() {
        for range ticker.C {
            m.cleanupInactiveStreams()
        }
    }()
}
