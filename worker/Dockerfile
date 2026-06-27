FROM golang:1.21-alpine AS builder

# Install dependencies
RUN apk add --no-cache \
    git \
    pkgconfig \
    opencv-dev \
    build-base

WORKDIR /app

# Copy go mod files
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build binary
RUN CGO_ENABLED=1 GOOS=linux go build -o worker main.go

# Final stage
FROM alpine:latest

# Install runtime dependencies
RUN apk add --no-cache \
    opencv \
    ffmpeg \
    ca-certificates

WORKDIR /app

# Copy binary
COPY --from=builder /app/worker .

# Copy config files if any
COPY --from=builder /app/.env .env

EXPOSE 8080

CMD ["./worker"]
