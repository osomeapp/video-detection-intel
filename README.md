# Live Object Detection with Claude AI

A mobile-first web application that combines real-time object detection using TensorFlow.js with intelligent scene analysis powered by Claude AI.

## Features

### 🚀 Real-time Detection
- **30+ FPS object detection** using TensorFlow.js COCO-SSD model
- **80+ object classes** including humans, vehicles, animals, and everyday objects
- **Bounding boxes and confidence scores** with color-coded labels
- **Mobile-optimized** camera interface

### 🧠 Claude AI Analysis
- **Automatic analysis** every 7 seconds when objects are detected
- **Tap-to-analyze** for on-demand detailed scene understanding
- **Context-aware insights** beyond basic object detection
- **Safety considerations** and environmental observations

### 📱 Mobile-First Design
- **Responsive interface** optimized for smartphones
- **Touch gestures** for interaction
- **Camera switching** (front/back camera support)
- **Performance monitoring** with FPS counter

## Quick Start

### 1. Installation
```bash
# Clone or download the project files
cd "Video detection"

# Install dependencies
npm install
```

### 2. Configure Claude API
```bash
# Copy the environment template
cp .env.example .env

# Edit .env and add your Claude API key
ANTHROPIC_API_KEY=your_claude_api_key_here
```

**Get your Claude API key:**
1. Visit [console.anthropic.com](https://console.anthropic.com/)
2. Create an account or sign in
3. Navigate to API Keys section
4. Generate a new API key
5. Add it to your `.env` file

### 3. Start the Server
```bash
# Start the application
npm start

# For development with auto-reload
npm run dev
```

### 4. Open in Browser
- **Desktop:** Open `http://localhost:3001`
- **Mobile:** Open `http://your-computer-ip:3001`

## How It Works

### Architecture
```
📱 Mobile Browser → TensorFlow.js (Real-time) → Object Detection
                 ↓
         Every 7 seconds + On-tap
                 ↓  
        🖥️ Backend Server → Claude API → Scene Analysis
```

### Detection Flow
1. **Camera Access:** WebRTC captures live video stream
2. **Real-time Detection:** TensorFlow.js processes frames at 30+ FPS
3. **Visual Overlay:** Bounding boxes and labels drawn on canvas
4. **Claude Analysis:** Periodic or manual detailed scene analysis
5. **Results Display:** Both basic detections and AI insights shown

## Usage Guide

### Basic Operation
1. **Allow camera access** when prompted
2. **Click "Start Detection"** to begin real-time object detection
3. **View live results** with bounding boxes and object labels
4. **Monitor performance** via FPS counter and object count

### Claude AI Features
- **Automatic Analysis:** Runs every 7 seconds when objects are detected
- **Manual Analysis:** Tap the video or "Claude Analysis" button
- **Detailed Insights:** Get context about scenes, activities, and safety considerations

### Mobile Tips
- **Use landscape orientation** for better detection accuracy
- **Ensure good lighting** for optimal AI performance
- **Point camera at scenes with objects** to trigger Claude analysis
- **Tap anywhere on video** for instant Claude analysis

## Technical Details

### Frontend Stack
- **HTML5 Canvas** for detection visualization
- **WebRTC API** for camera access
- **TensorFlow.js** with COCO-SSD model
- **Responsive CSS** for mobile optimization

### Backend Stack
- **Node.js** with Express server
- **Claude API** via Anthropic SDK
- **CORS enabled** for cross-origin requests
- **Error handling** with detailed user feedback

### Performance
- **Client-side ML:** No server processing for basic detection
- **Optimized model:** COCO-SSD for speed and accuracy balance
- **Efficient API usage:** Claude Haiku model for cost-effective analysis
- **Smart throttling:** Prevents excessive API calls

## Troubleshooting

### Camera Issues
- **Permission denied:** Allow camera access in browser settings
- **No camera found:** Check if camera is being used by another app
- **Poor quality:** Ensure adequate lighting and stable device position

### API Issues
- **Claude analysis failing:** Check your API key in `.env` file
- **Rate limit errors:** Wait a few seconds between manual analyses
- **Network errors:** Ensure stable internet connection

### Performance Issues
- **Low FPS:** Close other browser tabs and apps
- **High CPU usage:** Normal for real-time ML processing
- **Memory warnings:** Refresh page if running for extended periods

## Development

### File Structure
```
Video detection/
├── index.html          # Main web interface
├── app.js             # Frontend detection logic
├── style.css          # Mobile-responsive styles
├── server.js          # Backend API server
├── package.json       # Node.js dependencies
├── .env.example       # Environment template
└── README.md          # This file
```

### API Endpoints
- `GET /` - Serve main application
- `POST /api/analyze` - Claude AI analysis
- `GET /api/health` - Server health check

### Customization
- **Detection classes:** Modify color scheme in `getClassColor()`
- **Analysis frequency:** Change interval in `checkPeriodicClaudeAnalysis()`
- **Claude model:** Switch between Haiku/Sonnet/Opus in `server.js`
- **UI styling:** Customize appearance in `style.css`

## License

MIT License - Feel free to use and modify for your projects.

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Verify your API key configuration
3. Test with different devices/browsers
4. Check browser console for error messages