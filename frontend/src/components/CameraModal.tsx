import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  FormControlLabel,
  Switch,
  Slider,
  Typography,
  Box,
  Alert,
} from "@mui/material";
import { CreateCameraRequest } from "../types";
import { api } from "../services/api";

interface CameraModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (cameraData: CreateCameraRequest) => void;
}

const CameraModal: React.FC<CameraModalProps> = ({ open, onClose, onSave }) => {
  const [formData, setFormData] = useState<CreateCameraRequest>({
    name: "",
    rtspUrl: "",
    location: "",
    fpsLimit: 30,
    detectFaces: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!formData.name || !formData.rtspUrl) {
      setError("Name and RTSP URL are required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      onSave(formData);
      setFormData({
        name: "",
        rtspUrl: "",
        location: "",
        fpsLimit: 30,
        detectFaces: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create camera");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: "",
      rtspUrl: "",
      location: "",
      fpsLimit: 30,
      detectFaces: true,
    });
    setError("");
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add New Camera</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TextField
          autoFocus
          margin="normal"
          label="Camera Name"
          fullWidth
          variant="outlined"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          disabled={loading}
        />

        <TextField
          margin="normal"
          label="RTSP URL"
          fullWidth
          variant="outlined"
          placeholder="rtsp://username:password@192.168.1.100:554/stream"
          value={formData.rtspUrl}
          onChange={(e) =>
            setFormData({ ...formData, rtspUrl: e.target.value })
          }
          disabled={loading}
        />

        <TextField
          margin="normal"
          label="Location (Optional)"
          fullWidth
          variant="outlined"
          placeholder="e.g., Front Door, Office, Parking Lot"
          value={formData.location}
          onChange={(e) =>
            setFormData({ ...formData, location: e.target.value })
          }
          disabled={loading}
        />

        <Box sx={{ mt: 3, mb: 2 }}>
          <Typography gutterBottom>FPS Limit: {formData.fpsLimit}</Typography>
          <Slider
            value={formData.fpsLimit}
            onChange={(_, value) =>
              setFormData({ ...formData, fpsLimit: value as number })
            }
            min={1}
            max={60}
            step={1}
            marks={[
              { value: 1, label: "1" },
              { value: 15, label: "15" },
              { value: 30, label: "30" },
              { value: 60, label: "60" },
            ]}
            disabled={loading}
          />
        </Box>

        <FormControlLabel
          control={
            <Switch
              checked={formData.detectFaces}
              onChange={(e) =>
                setFormData({ ...formData, detectFaces: e.target.checked })
              }
              disabled={loading}
            />
          }
          label="Enable Face Detection"
        />
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>
          {loading ? "Creating..." : "Add Camera"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CameraModal;
