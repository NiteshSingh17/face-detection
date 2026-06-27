package config

import (
    "os"
    "strconv"
)

type Config struct {
    APIURL                    string
    MediaMTXURL              string
    Port                     string
    LogLevel                 string
    FaceDetectionModelPath   string
    MaxConcurrentStreams     int
    DetectionConfidenceThreshold float64
}

func Load() *Config {
    return &Config{
        APIURL:                    getEnv("API_URL", "http://localhost:3001"),
        MediaMTXURL:              getEnv("MEDIAMTX_URL", "http://localhost:8889"),
        Port:                     getEnv("PORT", "8080"),
        LogLevel:                 getEnv("LOG_LEVEL", "info"),
        FaceDetectionModelPath:   getEnv("FACE_DETECTION_MODEL_PATH", "/app/models/"),
        MaxConcurrentStreams:     getEnvInt("MAX_CONCURRENT_STREAMS", 4),
        DetectionConfidenceThreshold: getEnvFloat("DETECTION_CONFIDENCE_THRESHOLD", 0.7),
    }
}

func getEnv(key, defaultValue string) string {
    if value := os.Getenv(key); value != "" {
        return value
    }
    return defaultValue
}

func getEnvInt(key string, defaultValue int) int {
    if value := os.Getenv(key); value != "" {
        if intValue, err := strconv.Atoi(value); err == nil {
            return intValue
        }
    }
    return defaultValue
}

func getEnvFloat(key string, defaultValue float64) float64 {
    if value := os.Getenv(key); value != "" {
        if floatValue, err := strconv.ParseFloat(value, 64); err == nil {
            return floatValue
        }
    }
    return defaultValue
}
