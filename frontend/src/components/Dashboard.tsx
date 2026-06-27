import React, { useState } from "react";
import {
  Container,
  Box,
  Fab,
  Dialog,
} from "@mui/material";
import { Add as AddIcon } from "@mui/icons-material";
import { User, CreateCameraRequest } from "../types";
import ResponsiveAppBar from "./ResponsiveAppBar";
import CameraGrid from "./CameraGrid";
import CameraModal from "./CameraModal";
import AlertsList from "./AlertsList";
import { useCameras } from "../hooks/useCameras";

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [showAddCamera, setShowAddCamera] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);

  const {
    cameras,
    loading,
    error,
    addCamera,
    startStream,
    stopStream,
    deleteCamera,
  } = useCameras();

  const handleAddCamera = async (cameraData: CreateCameraRequest) => {
    try {
      await addCamera(cameraData);
      setShowAddCamera(false);
    } catch (error) {
      console.error("Failed to add camera:", error);
    }
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <ResponsiveAppBar
        user={user}
        onLogout={onLogout}
        onShowAlerts={() => setShowAlerts(true)}
        onShowAddCamera={() => setShowAddCamera(true)}
        alertCount={0}
      />

      <Container 
        maxWidth="xl" 
        sx={{ 
          mt: { xs: 2, sm: 3, md: 4 }, 
          mb: { xs: 2, sm: 3, md: 4 },
          px: { xs: 1, sm: 2, md: 3 }
        }}
      >
        <CameraGrid
          cameras={cameras}
          loading={loading}
          error={error}
          onStartStream={startStream}
          onStopStream={stopStream}
          onDeleteCamera={deleteCamera}
        />
      </Container>

      {/* Only show on mobile */}
      <Fab
        color="primary"
        aria-label="add camera"
        sx={{ 
          position: "fixed", 
          bottom: { xs: 16, sm: 24 }, 
          right: { xs: 16, sm: 24 },
          display: { xs: 'flex', md: 'none' } 
        }}
        onClick={() => setShowAddCamera(true)}
      >
        <AddIcon />
      </Fab>

      <CameraModal
        open={showAddCamera}
        onClose={() => setShowAddCamera(false)}
        onSave={handleAddCamera}
      />

      <Dialog
        open={showAlerts}
        onClose={() => setShowAlerts(false)}
        maxWidth="md"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            margin: { xs: 1, sm: 2 },
            maxHeight: { xs: '90vh', sm: '80vh' }
          }
        }}
      >
        <AlertsList onClose={() => setShowAlerts(false)} />
      </Dialog>
    </Box>
  );
};

export default Dashboard;
