# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a live object detection web application that combines real-time TensorFlow.js object detection with Claude AI scene analysis. It's a mobile-first hybrid system where the frontend performs 30+ FPS detection locally while the backend provides intelligent analysis via Claude API.

## Architecture

### Hybrid Detection System
- **Frontend (Browser)**: TensorFlow.js COCO-SSD model for real-time detection at 30+ FPS
- **Backend (Node.js)**: Express server that interfaces with Claude API for scene analysis
- **Communication**: Frontend captures frames and sends to backend for Claude analysis every 7 seconds or on user tap

### Key Components
- **app.js**: Main frontend logic handling camera access, TensorFlow detection loop, canvas rendering, and Claude API communication
- **server.js**: Express server with `/api/analyze` endpoint that processes images through Claude API
- **index.html**: Mobile-first interface with video element and canvas overlay for bounding boxes
- **style.css**: Responsive design optimized for mobile touch interfaces

### Detection Flow
1. WebRTC camera access → TensorFlow.js processes video frames → Canvas overlay with bounding boxes
2. Periodic/manual frame capture → Base64 encoding → Backend API → Claude analysis → Results display

## Development Commands

```bash
# Install dependencies
npm install

# Start production server (port 3001)
npm start

# Start development server with auto-reload
npm run dev

# Health check endpoint
curl http://localhost:3001/api/health
```

## Environment Configuration

The application requires Claude API key configuration:

```bash
# Copy template and configure
cp .env.example .env
# Edit .env to add: ANTHROPIC_API_KEY=your_key_here
```

Default port is 3001 (configurable via PORT environment variable).

## Key Technical Details

### Frontend Architecture
- **Global state**: Detection loop managed by `isDetecting` flag and `animationId` for requestAnimationFrame
- **Camera handling**: WebRTC with fallback from environment to user camera for mobile compatibility  
- **Detection visualization**: Canvas overlay system with color-coded bounding boxes per object class
- **Performance monitoring**: FPS counter and object count tracking

### Backend Architecture
- **Claude integration**: Uses Haiku model for cost-effective analysis with 300 token limit
- **Image processing**: Accepts base64 images up to 50MB, converts for Claude API
- **Error handling**: Specific error messages for API key issues, rate limits, and network problems
- **CORS enabled**: Supports cross-origin requests for frontend communication

### Customization Points
- **Detection frequency**: Modify `checkPeriodicClaudeAnalysis()` interval (currently 7 seconds)
- **Object colors**: Update `getClassColor()` function for different class color schemes
- **Claude model**: Change from Haiku to Sonnet/Opus in server.js for different analysis depth
- **Analysis prompts**: Modify prompt logic in `/api/analyze` endpoint based on detection context