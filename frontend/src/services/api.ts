import { 
  LoginRequest, 
  AuthResponse, 
  Camera, 
  CreateCameraRequest, 
  UpdateCameraRequest,
  Alert 
} from '../types'

class ApiService {
  private baseUrl: string
  private authToken: string = ''

  constructor() {
    this.baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001'
  }

  setAuthToken(token: string) {
    this.authToken = token
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`
    }

    const response = await fetch(url, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Request failed' }))
      throw new Error(errorData.message || `HTTP ${response.status}`)
    }

    return response.json()
  }

  // Auth
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    })
  }

  // Cameras
  async getCameras(): Promise<Camera[]> {
    return this.request<Camera[]>('/cameras')
  }

  async createCamera(camera: CreateCameraRequest): Promise<Camera> {
    return this.request<Camera>('/cameras', {
      method: 'POST',
      body: JSON.stringify(camera),
    })
  }

  async deleteCamera(id: string): Promise<void> {
    return this.request<void>(`/cameras/${id}`, {
      method: 'DELETE',
    })
  }

  async startStream(id: string): Promise<void> {
    return this.request<void>(`/cameras/${id}/start`, {
      method: 'POST',
    })
  }

  async stopStream(id: string): Promise<void> {
    return this.request<void>(`/cameras/${id}/stop`, {
      method: 'POST',
    })
  }

  // Alerts
  async getAlerts(params: { page?: number; limit?: number; cameraId?: string } = {}): Promise<{
    alerts: Alert[]
    total: number
    page: number
    limit: number
  }> {
    const searchParams = new URLSearchParams()
    if (params.page) searchParams.set('page', params.page.toString())
    if (params.limit) searchParams.set('limit', params.limit.toString())
    if (params.cameraId) searchParams.set('cameraId', params.cameraId)

    const queryString = searchParams.toString()
    const endpoint = `/alerts${queryString ? `?${queryString}` : ''}`
    
    return this.request(endpoint)
  }
}

export const api = new ApiService()
