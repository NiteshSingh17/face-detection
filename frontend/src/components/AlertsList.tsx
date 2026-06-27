import React, { useState, useEffect } from 'react'
import {
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Typography,
  Box,
  Chip,
  Pagination,
  CircularProgress
} from '@mui/material'
import { NotificationImportant, Camera } from '@mui/icons-material'
import { Alert } from '../types'
import { api } from '../services/api'

interface AlertsListProps {
  onClose: () => void
}

const AlertsList: React.FC<AlertsListProps> = ({ onClose }) => {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    loadAlerts()
  }, [page])

  const loadAlerts = async () => {
    setLoading(true)
    try {
      const response = await api.getAlerts({ page, limit: 10 })
      setAlerts(response.alerts)
      setTotalPages(Math.ceil(response.total / 10))
    } catch (error) {
      console.error('Failed to load alerts:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'success'
    if (confidence >= 0.6) return 'warning'
    return 'error'
  }

  return (
    <>
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <NotificationImportant />
          Recent Alerts
        </Box>
      </DialogTitle>

      <DialogContent>
        {loading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress />
          </Box>
        ) : alerts.length === 0 ? (
          <Box textAlign="center" py={4}>
            <Typography color="text.secondary">
              No alerts found
            </Typography>
          </Box>
        ) : (
          <List>
            {alerts.map((alert) => (
              <ListItem key={alert.id} divider>
                <ListItemAvatar>
                  <Avatar>
                    <Camera />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box display="flex" alignItems="center" gap={1}>
                      <Typography variant="subtitle1">
                        {alert.camera.name}
                      </Typography>
                      <Chip
                        label={`${Math.round(alert.confidence * 100)}%`}
                        color={getConfidenceColor(alert.confidence) as any}
                        size="small"
                      />
                    </Box>
                  }
                  secondary={
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        {alert.detections.length} face(s) detected
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {formatTimestamp(alert.timestamp)}
                      </Typography>
                      {alert.camera.location && (
                        <Typography variant="body2" color="text.secondary">
                          📍 {alert.camera.location}
                        </Typography>
                      )}
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}

        {totalPages > 1 && (
          <Box display="flex" justifyContent="center" mt={2}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(_, newPage) => setPage(newPage)}
              color="primary"
            />
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </>
  )
}

export default AlertsList
