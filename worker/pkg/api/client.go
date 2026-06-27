package api

import (
    "bytes"
    "encoding/json"
    "fmt"
    "net/http"
    "time"
)

type Client struct {
    baseURL    string
    httpClient *http.Client
}

type AlertPayload struct {
    CameraID    string          `json:"cameraId"`
    Detections  []FaceDetection `json:"detections"`
    Confidence  float64         `json:"confidence"`
    FrameURL    string          `json:"frameUrl,omitempty"`
}

type FaceDetection struct {
    X          float64 `json:"x"`
    Y          float64 `json:"y"`
    Width      float64 `json:"width"`
    Height     float64 `json:"height"`
    Confidence float64 `json:"confidence"`
}

type StreamStats struct {
    CameraID string  `json:"cameraId"`
    FPS      float64 `json:"fps"`
    Viewers  int     `json:"viewers"`
    Uptime   int64   `json:"uptime"`
}

func NewClient(baseURL string) *Client {
    return &Client{
        baseURL: baseURL,
        httpClient: &http.Client{
            Timeout: 10 * time.Second,
        },
    }
}

func (c *Client) SendAlert(payload AlertPayload) error {
    jsonData, err := json.Marshal(payload)
    if err != nil {
        return fmt.Errorf("failed to marshal alert payload: %w", err)
    }

    req, err := http.NewRequest("POST", c.baseURL+"/alerts", bytes.NewBuffer(jsonData))
    if err != nil {
        return fmt.Errorf("failed to create request: %w", err)
    }

    req.Header.Set("Content-Type", "application/json")

    resp, err := c.httpClient.Do(req)
    if err != nil {
        return fmt.Errorf("failed to send alert: %w", err)
    }
    defer resp.Body.Close()

    if resp.StatusCode != http.StatusCreated {
        return fmt.Errorf("failed to create alert, status: %d", resp.StatusCode)
    }

    return nil
}

func (c *Client) SendStreamStats(stats StreamStats) error {
    jsonData, err := json.Marshal(stats)
    if err != nil {
        return fmt.Errorf("failed to marshal stream stats: %w", err)
    }

    req, err := http.NewRequest("POST", c.baseURL+"/stream-stats", bytes.NewBuffer(jsonData))
    if err != nil {
        return fmt.Errorf("failed to create request: %w", err)
    }

    req.Header.Set("Content-Type", "application/json")

    resp, err := c.httpClient.Do(req)
    if err != nil {
        return fmt.Errorf("failed to send stream stats: %w", err)
    }
    defer resp.Body.Close()

    return nil
}

func (c *Client) NotifyStreamStatus(cameraID string, isStreaming bool) error {
    payload := map[string]interface{}{
        "cameraId":    cameraID,
        "isStreaming": isStreaming,
        "timestamp":   time.Now().UTC(),
    }

    jsonData, err := json.Marshal(payload)
    if err != nil {
        return fmt.Errorf("failed to marshal stream status: %w", err)
    }

    req, err := http.NewRequest("POST", c.baseURL+"/camera-status", bytes.NewBuffer(jsonData))
    if err != nil {
        return fmt.Errorf("failed to create request: %w", err)
    }

    req.Header.Set("Content-Type", "application/json")

    resp, err := c.httpClient.Do(req)
    if err != nil {
        return fmt.Errorf("failed to send stream status: %w", err)
    }
    defer resp.Body.Close()

    return nil
}
