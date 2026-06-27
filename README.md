

https://github.com/user-attachments/assets/6d6b019d-9d49-426c-ba4e-68631471e2d5


# Face Detection Dashboard (Webcam + RTSP)

Full-stack, multi-service app with a React dashboard, Node.js API, Go worker, and MediaMTX for live RTSP relays with FFmpeg. Supports webcam face detection via TensorFlow.js and IP camera playback via HLS or WebRTC.

---

## Overview & Architecture
- Frontend: Vite + React + MUI, webcam detection with TensorFlow.js, playback using HLS.js or WebRTC.  
- Backend API: Node.js + Express with JWT auth, user management, and CRUD for cameras/alerts.  
- Worker: Go service using FFmpeg to relay RTSP/MJPEG → RTMP, with REST endpoints for start/stop/status/test.  
- MediaMTX: Real-time server for ingest (RTMP) and distribution (HLS/WebRTC).  

#### Flow:
        1. Browser UI → Node API for auth/config.  
        2. API triggers Worker → validates streams, invokes FFmpeg → MediaMTX.  
        3. MediaMTX serves HLS/WebRTC to browser.  

---

## Components
- Frontend: Dashboard with TensorFlow.js face detection, HLS/WebRTC video players.  
- API: Express + JWT, CRUD endpoints.  
- Worker: Gin server exposing `/start`, `/stop/:id`, `/status/:id`, `/test-rtsp`.  
- MediaMTX: Handles RTSP, RTMP, HLS.  

---

## Prerequisites
- Node.js 18+  
- Go 1.21+  
- FFmpeg in PATH  
- Docker for MediaMTX  

---

## Environment Variables
#### Frontend `.env`:
```
VITE_API_URL=http://localhost:3001
```

#### Backend `.env`:
```PORT=3001
JWT_SECRET=change_me
```

#### Worker (default): `WORKER\PORT=8080`


```
## Install & Run
```bash
# Install
cd frontend && npm install
cd backend && npm install
cd worker && go mod tidy

# Run MediaMTX
docker run --rm -it \
  -p 1935:1935 \
  -p 8888:8888 \
  -p 8889:8889 \
  -p 8554:8554 \
  bluenviron/mediamtx:latest

# Run services
cd worker && go run main.go
cd backend && npm run dev
cd frontend && npm run dev
````

Ports: `1935` RTMP ingest, `8888` HLS, `8889` WebRTC (WHEP).

---

## Camera Setup

* Webcam: `webcam://default` → browser getUserMedia + TensorFlow\.js detection.
* RTSP: Provide RTSP URL → Worker launches FFmpeg relay → MediaMTX → HLS/WebRTC.

---

## Worker API

* `POST /start {cameraId, rtspUrl, fpsLimit}` → start relay, return HLS/WebRTC URLs.
* `POST /stop/:cameraId` → stop relay.
* `GET /status/:cameraId` → status, uptime, playback URLs.
* `POST /test-rtsp {rtspUrl}` → validate with ffprobe.

---

## Security

* Protect API with JWT.
* Sanitize inputs, prevent SSRF/command injection.
* Avoid exposing credentials in RTSP URLs/logs.
