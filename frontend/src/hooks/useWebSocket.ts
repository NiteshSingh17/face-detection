import { useState, useEffect, useRef } from 'react'
import { WebSocketMessage } from '../types'
import { io, Socket } from 'socket.io-client'

export const useWebSocket = () => {
  const [messages, setMessages] = useState<WebSocketMessage[]>([])
  const [connected, setConnected] = useState(false)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return

    const socket = io(import.meta.env.VITE_WS_URL, {
      auth: { token }
    })

    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
    })

    socket.on('disconnect', () => {
      setConnected(false)
    })

    socket.on('alert', (data) => {
      const message: WebSocketMessage = {
        type: 'alert',
        data
      }
      setMessages(prev => [...prev.slice(-99), message]) // Keep last 100 messages
    })

    socket.on('stream_stats', (data) => {
      const message: WebSocketMessage = {
        type: 'stream_stats',
        data
      }
      setMessages(prev => [...prev.slice(-99), message])
    })

    socket.on('camera_status', (data) => {
      const message: WebSocketMessage = {
        type: 'camera_status',
        data
      }
      setMessages(prev => [...prev.slice(-99), message])
    })

    return () => {
      socket.disconnect()
    }
  }, [])

  const sendMessage = (type: string, data: any) => {
    if (socketRef.current && connected) {
      socketRef.current.emit(type, data)
    }
  }

  return {
    messages,
    connected,
    sendMessage
  }
}
