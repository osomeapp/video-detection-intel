// Global variables
let video, canvas, ctx, model;
let isDetecting = false;
let animationId;
let detectionResults = [];
let lastClaudeAnalysis = 0;
let fpsCounter = 0;
let fpsInterval;

// DOM elements
const videoElement = document.getElementById('video');
const canvasElement = document.getElementById('canvas');
const toggleBtn = document.getElementById('toggleDetection');
const claudeBtn = document.getElementById('claudeAnalysis');
const statusElement = document.getElementById('status');
const fpsElement = document.getElementById('fps');
const objectCountElement = document.getElementById('objectCount');
const detectionListElement = document.getElementById('detectionList');
const claudeResultsElement = document.getElementById('claudeResults');
const claudeOverlay = document.getElementById('claudeOverlay');
const claudeText = document.getElementById('claudeText');
const closeOverlayBtn = document.getElementById('closeClaudeOverlay');
const aiProviderSelect = document.getElementById('aiProvider');

// Initialize the application
async function init() {
    try {
        updateStatus('Initializing camera...');
        await setupCamera();
        
        updateStatus('Loading AI model...');
        await loadModel();
        
        updateStatus('Ready');
        toggleBtn.disabled = false;
        claudeBtn.disabled = false;
        
        setupEventListeners();
        startFPSCounter();
        
    } catch (error) {
        console.error('Initialization error:', error);
        updateStatus('Error: ' + error.message);
    }
}

// Setup camera access
async function setupCamera() {
    video = videoElement;
    canvas = canvasElement;
    ctx = canvas.getContext('2d');

    const constraints = {
        video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'environment' // Use back camera on mobile
        }
    };

    try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = stream;
        
        return new Promise((resolve) => {
            video.onloadedmetadata = () => {
                // Set canvas dimensions to match video
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                resolve();
            };
        });
    } catch (error) {
        // Fallback to user camera if environment camera fails
        const fallbackConstraints = {
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'user'
            }
        };
        
        const stream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
        video.srcObject = stream;
        
        return new Promise((resolve) => {
            video.onloadedmetadata = () => {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                resolve();
            };
        });
    }
}

// Load TensorFlow.js model
async function loadModel() {
    model = await cocoSsd.load();
}

// Setup event listeners
function setupEventListeners() {
    toggleBtn.addEventListener('click', toggleDetection);
    claudeBtn.addEventListener('click', triggerClaudeAnalysis);
    closeOverlayBtn.addEventListener('click', hideClaudeOverlay);
    
    // Add tap-to-analyze on video
    video.addEventListener('click', triggerClaudeAnalysis);
}

// Toggle detection on/off
function toggleDetection() {
    if (!isDetecting) {
        startDetection();
    } else {
        stopDetection();
    }
}

// Start detection loop
function startDetection() {
    isDetecting = true;
    toggleBtn.textContent = 'Stop Detection';
    toggleBtn.classList.remove('primary');
    toggleBtn.classList.add('secondary');
    updateStatus('Detecting...');
    
    detectLoop();
}

// Stop detection loop
function stopDetection() {
    isDetecting = false;
    toggleBtn.textContent = 'Start Detection';
    toggleBtn.classList.remove('secondary');
    toggleBtn.classList.add('primary');
    updateStatus('Stopped');
    
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    objectCountElement.textContent = '0';
}

// Main detection loop
async function detectLoop() {
    if (!isDetecting || !model) return;
    
    try {
        // Run detection
        const predictions = await model.detect(video);
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw detections
        drawDetections(predictions);
        
        // Update UI
        updateDetectionInfo(predictions);
        
        // Check for periodic Claude analysis
        checkPeriodicClaudeAnalysis();
        
        fpsCounter++;
        
    } catch (error) {
        console.error('Detection error:', error);
    }
    
    animationId = requestAnimationFrame(detectLoop);
}

// Draw detection boxes and labels
function drawDetections(predictions) {
    predictions.forEach(prediction => {
        const [x, y, width, height] = prediction.bbox;
        const { class: className, score } = prediction;
        
        // Draw bounding box
        ctx.strokeStyle = getClassColor(className);
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width, height);
        
        // Draw label background
        ctx.fillStyle = getClassColor(className);
        const label = `${className} (${Math.round(score * 100)}%)`;
        const textWidth = ctx.measureText(label).width;
        ctx.fillRect(x, y - 25, textWidth + 10, 25);
        
        // Draw label text
        ctx.fillStyle = 'white';
        ctx.font = '16px Arial';
        ctx.fillText(label, x + 5, y - 7);
    });
}

// Get color for different object classes
function getClassColor(className) {
    const colors = {
        'person': '#ff6b6b',
        'car': '#4ecdc4',
        'truck': '#45b7d1',
        'bicycle': '#96ceb4',
        'motorcycle': '#ffeaa7',
        'bus': '#dda0dd',
        'dog': '#98d8c8',
        'cat': '#f7dc6f',
        'bird': '#bb8fce'
    };
    
    return colors[className] || '#00d4ff';
}

// Update detection information
function updateDetectionInfo(predictions) {
    objectCountElement.textContent = predictions.length;
    
    // Update detection list
    detectionResults = predictions.map(p => ({
        class: p.class,
        score: p.score,
        timestamp: Date.now()
    }));
    
    displayDetectionList();
}

// Display detection list
function displayDetectionList() {
    const uniqueDetections = {};
    
    detectionResults.forEach(detection => {
        if (!uniqueDetections[detection.class] || uniqueDetections[detection.class].score < detection.score) {
            uniqueDetections[detection.class] = detection;
        }
    });
    
    const html = Object.values(uniqueDetections)
        .sort((a, b) => b.score - a.score)
        .map(detection => `
            <div class="detection-item">
                <span>${detection.class}</span>
                <span class="detection-confidence">${Math.round(detection.score * 100)}%</span>
            </div>
        `).join('');
    
    detectionListElement.innerHTML = html || '<p class="placeholder">No objects detected</p>';
}

// Check if periodic Claude analysis should run
function checkPeriodicClaudeAnalysis() {
    const now = Date.now();
    const timeSinceLastAnalysis = now - lastClaudeAnalysis;
    
    // Run Claude analysis every 7 seconds if there are detections
    if (timeSinceLastAnalysis > 7000 && detectionResults.length > 0) {
        triggerClaudeAnalysis(true); // true = automatic analysis
    }
}

// Trigger Claude analysis
async function triggerClaudeAnalysis(isAutomatic = false) {
    if (!isAutomatic) {
        claudeBtn.disabled = true;
    }
    
    try {
        showClaudeOverlay(isAutomatic);
        
        // Capture current frame
        const imageData = captureFrame();
        
        // Send to Claude API
        const analysis = await sendToClaudeAPI(imageData, detectionResults);
        
        // Display results
        displayClaudeResults(analysis, isAutomatic);
        
        lastClaudeAnalysis = Date.now();
        
    } catch (error) {
        console.error('Claude analysis error:', error);
        claudeText.textContent = 'Analysis failed: ' + error.message;
        setTimeout(() => hideClaudeOverlay(), 3000);
    } finally {
        claudeBtn.disabled = false;
    }
}

// Capture current video frame
function captureFrame() {
    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = video.videoWidth;
    captureCanvas.height = video.videoHeight;
    const captureCtx = captureCanvas.getContext('2d');
    
    captureCtx.drawImage(video, 0, 0);
    
    return captureCanvas.toDataURL('image/jpeg', 0.8);
}

// Send image to AI API
async function sendToClaudeAPI(imageData, detections) {
    const provider = aiProviderSelect.value;
    
    const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            image: imageData,
            detections: detections.map(d => ({
                class: d.class,
                confidence: Math.round(d.score * 100)
            })),
            provider: provider
        })
    });
    
    if (!response.ok) {
        const error = await response.text();
        throw new Error(`API Error: ${error}`);
    }
    
    const data = await response.json();
    return data.analysis;
}

// Show Claude overlay
function showClaudeOverlay(isAutomatic) {
    claudeOverlay.classList.remove('hidden');
    claudeText.textContent = isAutomatic ? 
        'Running automatic Claude analysis...' : 
        'Analyzing scene with Claude...';
}

// Hide Claude overlay
function hideClaudeOverlay() {
    claudeOverlay.classList.add('hidden');
}

// Display Claude analysis results
function displayClaudeResults(analysis, isAutomatic) {
    const timestamp = new Date().toLocaleTimeString();
    const analysisType = isAutomatic ? '🤖 Auto Analysis' : '👆 Manual Analysis';
    
    const resultHTML = `
<div style="margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.1);">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <strong style="color: #00d4ff;">${analysisType}</strong>
        <small style="opacity: 0.7;">${timestamp}</small>
    </div>
    <div>${analysis}</div>
</div>`;
    
    // Prepend to results (most recent first)
    claudeResultsElement.innerHTML = resultHTML + claudeResultsElement.innerHTML;
    
    // Hide overlay after a delay
    setTimeout(() => hideClaudeOverlay(), 2000);
}

// Start FPS counter
function startFPSCounter() {
    fpsInterval = setInterval(() => {
        fpsElement.textContent = fpsCounter;
        fpsCounter = 0;
    }, 1000);
}

// Update status
function updateStatus(message) {
    statusElement.textContent = message;
}

// Initialize app when page loads
document.addEventListener('DOMContentLoaded', init);

// Handle page visibility changes (pause detection when tab is hidden)
document.addEventListener('visibilitychange', () => {
    if (document.hidden && isDetecting) {
        stopDetection();
        updateStatus('Paused (tab hidden)');
    }
});