export interface User {
  id: string
  username: string
  email?: string
}

export interface Camera {
  id: string
  name: string
  rtspUrl: string
  location?: string
  isStreaming: boolean
  fpsLimit?: number
  detectFaces?: boolean
  userId: string
  createdAt: string
  updatedAt?: string
}

export interface FaceDetection {
  x: number
  y: number
  width: number
  height: number
  confidence: number
}

export interface Alert {
  id: string
  cameraId: string
  camera: Camera
  detections: FaceDetection[]
  frameUrl?: string
  confidence: number
  timestamp: string
  processed?: boolean
}

export interface LoginRequest {
  username: string
  password: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface CreateCameraRequest {
  name: string
  rtspUrl: string
  location?: string
  fpsLimit?: number
  detectFaces?: boolean
}

export interface UpdateCameraRequest {
  name?: string
  rtspUrl?: string
  location?: string
  fpsLimit?: number
  detectFaces?: boolean
}

export interface WebSocketMessage {
  type: 'alert' | 'stream_stats' | 'camera_status'
  data: any
}
