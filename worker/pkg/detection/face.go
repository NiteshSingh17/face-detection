package detection

import (
    "face-detection-worker/pkg/api"
    "fmt"
    "image"
    "log"
    "path/filepath"

    "gocv.io/x/gocv"
)

type FaceDetector struct {
    classifier gocv.CascadeClassifier
    dnnNet     gocv.Net
    useDNN     bool
    modelPath  string
}

// NewFaceDetector creates a new face detector
func NewFaceDetector(modelPath string) (*FaceDetector, error) {
    detector := &FaceDetector{
        modelPath: modelPath,
    }

    // Try to load DNN model first (more accurate)
    err := detector.loadDNNModel()
    if err != nil {
        log.Printf("Failed to load DNN model, falling back to Haar Cascade: %v", err)
        // Fallback to Haar Cascade
        err = detector.loadHaarCascade()
        if err != nil {
            return nil, fmt.Errorf("failed to load both DNN and Haar Cascade models: %w", err)
        }
    }

    return detector, nil
}

// loadDNNModel loads OpenCV DNN face detection model
func (fd *FaceDetector) loadDNNModel() error {
    // Try to load OpenCV DNN face detection model
    prototxtPath := filepath.Join(fd.modelPath, "deploy.prototxt")
    modelPath := filepath.Join(fd.modelPath, "res10_300x300_ssd_iter_140000.caffemodel")

    net := gocv.ReadNet(modelPath, prototxtPath)
    if net.Empty() {
        return fmt.Errorf("failed to load DNN model from %s", modelPath)
    }

    // Set DNN backend and target
    net.SetPreferableBackend(gocv.NetBackendOpenCV)
    net.SetPreferableTarget(gocv.NetTargetCPU)

    fd.dnnNet = net
    fd.useDNN = true
    log.Println("Loaded DNN face detection model")
    return nil
}

// loadHaarCascade loads Haar Cascade classifier
func (fd *FaceDetector) loadHaarCascade() error {
    // Use built-in Haar Cascade for face detection
    classifier := gocv.NewCascadeClassifier()
    
    // Try to load from custom path first
    cascadePath := filepath.Join(fd.modelPath, "haarcascade_frontalface_alt.xml")
    if !classifier.Load(cascadePath) {
        // Fallback to default OpenCV data
        if !classifier.Load("data/haarcascade_frontalface_alt.xml") {
            return fmt.Errorf("failed to load Haar Cascade classifier")
        }
    }

    fd.classifier = classifier
    fd.useDNN = false
    log.Println("Loaded Haar Cascade face detection model")
    return nil
}

// DetectFaces detects faces in the given frame
func (fd *FaceDetector) DetectFaces(frame *gocv.Mat) []api.FaceDetection {
    if frame.Empty() {
        return nil
    }

    if fd.useDNN {
        return fd.detectWithDNN(frame)
    }
    return fd.detectWithHaarCascade(frame)
}

// detectWithDNN uses DNN model for face detection
func (fd *FaceDetector) detectWithDNN(frame *gocv.Mat) []api.FaceDetection {
    frameSize := frame.Size()
    frameHeight := float64(frameSize[0])
    frameWidth := float64(frameSize[1])

    // Create blob from frame
    blob := gocv.BlobFromImage(*frame, 1.0, image.Point{X: 300, Y: 300}, 
        gocv.NewScalar(104, 117, 123, 0), false, false, gocv.MatTypeCV32F)
    defer blob.Close()

    // Set input to the network
    fd.dnnNet.SetInput(blob, "")

    // Run forward pass
    detections := fd.dnnNet.Forward("")
    defer detections.Close()

    var faces []api.FaceDetection

    // Process detections
    for i := 0; i < detections.Total(); i += 7 {
        confidence := detections.GetFloatAt(0, i+2)
        
        if confidence > 0.5 { 
            x1 := detections.GetFloatAt(0, i+3) * frameWidth
            y1 := detections.GetFloatAt(0, i+4) * frameHeight
            x2 := detections.GetFloatAt(0, i+5) * frameWidth
            y2 := detections.GetFloatAt(0, i+6) * frameHeight

            // Convert to relative coordinates (0-1)
            face := api.FaceDetection{
                X:          x1 / frameWidth,
                Y:          y1 / frameHeight,
                Width:      (x2 - x1) / frameWidth,
                Height:     (y2 - y1) / frameHeight,
                Confidence: float64(confidence),
            }

            faces = append(faces, face)
        }
    }

    return faces
}

// detectWithHaarCascade uses Haar Cascade for face detection
func (fd *FaceDetector) detectWithHaarCascade(frame *gocv.Mat) []api.FaceDetection {
    // Convert to grayscale for Haar Cascade
    gray := gocv.NewMat()
    defer gray.Close()
    gocv.CvtColor(*frame, &gray, gocv.ColorBGRToGray)

    // Detect faces
    rects := fd.classifier.DetectMultiScale(gray)

    frameSize := frame.Size()
    frameHeight := float64(frameSize[0])
    frameWidth := float64(frameSize[1])

    var faces []api.FaceDetection
    for _, rect := range rects {
        // Convert to relative coordinates (0-1)
        face := api.FaceDetection{
            X:          float64(rect.Min.X) / frameWidth,
            Y:          float64(rect.Min.Y) / frameHeight,
            Width:      float64(rect.Dx()) / frameWidth,
            Height:     float64(rect.Dy()) / frameHeight,
            Confidence: 0.8,
        }

        faces = append(faces, face)
    }

    return faces
}

// Close releases resources
func (fd *FaceDetector) Close() {
    if fd.useDNN && !fd.dnnNet.Empty() {
        fd.dnnNet.Close()
    }
    if !fd.useDNN && !fd.classifier.Empty() {
        fd.classifier.Close()
    }
}

// GetModelInfo returns information about the loaded model
func (fd *FaceDetector) GetModelInfo() map[string]interface{} {
    return map[string]interface{}{
        "useDNN":    fd.useDNN,
        "modelPath": fd.modelPath,
        "loaded":    !fd.classifier.Empty() || !fd.dnnNet.Empty(),
    }
}

// SetConfidenceThreshold sets the confidence threshold for detections
func (fd *FaceDetector) SetConfidenceThreshold(threshold float64) {
    // This would be used in the detection methods
    // For now, it's hardcoded in the detection methods
    log.Printf("Setting confidence threshold to: %.2f", threshold)
}

// PreprocessFrame prepares frame for face detection
func (fd *FaceDetector) PreprocessFrame(frame *gocv.Mat) *gocv.Mat {
    if frame.Empty() {
        return frame
    }

    processed := gocv.NewMat()
    frame.CopyTo(&processed)

    return &processed
}

// PostprocessDetections filters and validates detections
func (fd *FaceDetector) PostprocessDetections(detections []api.FaceDetection, minSize float64) []api.FaceDetection {
    var filtered []api.FaceDetection

    for _, detection := range detections {
        // Filter by minimum size
        if detection.Width >= minSize && detection.Height >= minSize {
            // Validate coordinates are within bounds
            if detection.X >= 0 && detection.Y >= 0 &&
               detection.X+detection.Width <= 1 && detection.Y+detection.Height <= 1 {
                filtered = append(filtered, detection)
            }
        }
    }

    return filtered
}
