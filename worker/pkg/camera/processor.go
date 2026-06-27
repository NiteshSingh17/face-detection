package camera

import (
    "fmt"
    "image"
    "log"

    "gocv.io/x/gocv"
)

type FrameProcessor struct {
    resizeWidth  int
    resizeHeight int
    qualityJPEG  int
}

func NewFrameProcessor() *FrameProcessor {
    return &FrameProcessor{
        resizeWidth:  640,
        resizeHeight: 480,
        qualityJPEG:  80,
    }
}

// ProcessFrame handles frame processing, resizing, and encoding
func (fp *FrameProcessor) ProcessFrame(src *gocv.Mat) (*gocv.Mat, error) {
    if src.Empty() {
        return nil, fmt.Errorf("empty frame")
    }

    // Create output mat
    processed := gocv.NewMat()

    // Resize frame if needed
    originalSize := src.Size()
    if originalSize[1] > fp.resizeWidth || originalSize[0] > fp.resizeHeight {
        gocv.Resize(*src, &processed, 
            image.Point{X: fp.resizeWidth, Y: fp.resizeHeight}, 
            0, 0, gocv.InterpolationLinear)
    } else {
        src.CopyTo(&processed)
    }

    return &processed, nil
}

// EncodeJPEG converts a Mat to JPEG bytes
func (fp *FrameProcessor) EncodeJPEG(frame *gocv.Mat) ([]byte, error) {
    if frame.Empty() {
        return nil, fmt.Errorf("empty frame")
    }

    buf, err := gocv.IMEncode(gocv.JPEGFileExt, *frame)
    if err != nil {
        return nil, fmt.Errorf("failed to encode JPEG: %w", err)
    }

    return buf.GetBytes(), nil
}

// DrawDetections draws bounding boxes for face detections
func (fp *FrameProcessor) DrawDetections(frame *gocv.Mat, detections []Detection) {
    if frame.Empty() {
        return
    }

    for _, detection := range detections {
        // Convert relative coordinates to absolute
        frameSize := frame.Size()
        x := int(detection.X * float64(frameSize[1]))
        y := int(detection.Y * float64(frameSize[0]))
        width := int(detection.Width * float64(frameSize[1]))
        height := int(detection.Height * float64(frameSize[0]))

        // Draw rectangle
        rect := image.Rectangle{
            Min: image.Point{X: x, Y: y},
            Max: image.Point{X: x + width, Y: y + height},
        }

        gocv.Rectangle(frame, rect, gocv.NewScalar(0, 255, 0, 0), 2)

        // Draw confidence text
        confidenceText := fmt.Sprintf("%.2f", detection.Confidence)
        gocv.PutText(frame, confidenceText, 
            image.Point{X: x, Y: y - 10},
            gocv.FontHersheySimplex, 0.5, gocv.NewScalar(0, 255, 0, 0), 1)
    }
}

type Detection struct {
    X, Y, Width, Height float64
    Confidence          float64
}

// SaveFrame saves a frame as JPEG file
func (fp *FrameProcessor) SaveFrame(frame *gocv.Mat, filename string) error {
    if frame.Empty() {
        return fmt.Errorf("empty frame")
    }

    success := gocv.IMWrite(filename, *frame)
    if !success {
        return fmt.Errorf("failed to save frame to %s", filename)
    }

    log.Printf("Frame saved to %s", filename)
    return nil
}

// GetFrameInfo returns basic information about a frame
func (fp *FrameProcessor) GetFrameInfo(frame *gocv.Mat) map[string]interface{} {
    if frame.Empty() {
        return map[string]interface{}{
            "empty": true,
        }
    }

    size := frame.Size()
    return map[string]interface{}{
        "width":    size[1],
        "height":   size[0],
        "channels": frame.Channels(),
        "type":     frame.Type(),
        "empty":    false,
    }
}
