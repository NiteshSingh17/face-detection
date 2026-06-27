import React from 'react'
import { Grid, Typography, Box, CircularProgress } from '@mui/material'
import CameraTile from './CameraTile'
import { Camera } from '../types'

interface CameraGridProps {
  cameras: Camera[]
  loading: boolean
  error: string
  onStartStream: (cameraId: string) => void
  onStopStream: (cameraId: string) => void
  onDeleteCamera: (cameraId: string) => void
}

const CameraGrid: React.FC<CameraGridProps> = ({
  cameras,
  loading,
  error,
  onStartStream,
  onStopStream,
  onDeleteCamera
}) => {
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px">
        <CircularProgress />
      </Box>
    )
  }

  if (error) {
    return (
      <Box textAlign="center" py={4}>
        <Typography color="error">{error}</Typography>
      </Box>
    )
  }

  if (cameras.length === 0) {
    return (
      <Box textAlign="center" py={8}>
        <Typography variant="h6" color="text.secondary">
          No cameras configured
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Click the + button to add your first camera
        </Typography>
      </Box>
    )
  }

  return (
    <Grid container spacing={3}>
      {cameras.map((camera) => (
        <Grid item xs={12} sm={6} md={4} lg={3} key={camera.id}>
          <CameraTile
            camera={camera}
            onStart={() => onStartStream(camera.id)}
            onStop={() => onStopStream(camera.id)}
            onDelete={() => onDeleteCamera(camera.id)}
          />
        </Grid>
      ))}
    </Grid>
  )
}

export default CameraGrid
