const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import Anthropic SDK
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Anthropic client
const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY
});

// Analysis functions
async function analyzeWithClaude(image, detections) {
    // Prepare the prompt based on detections
    let prompt = `Analyze this image from a live camera feed. `;
    
    if (detections && detections.length > 0) {
        prompt += `TensorFlow.js has already detected these objects: ${detections.map(d => `${d.class} (${d.confidence}%)`).join(', ')}. `;
        prompt += `Please provide additional insights about:
1. What's happening in the scene?
2. Are there any interesting details or patterns?
3. Any safety considerations or notable observations?
4. Context about the environment or setting?

Keep your response concise but informative (2-3 sentences).`;
    } else {
        prompt += `No objects were detected by the initial AI system. Please analyze what you can see in this image and describe:
1. What objects or people are visible?
2. What's the setting or context?
3. Any notable details or activities?

Keep your response concise but informative (2-3 sentences).`;
    }
    
    // Convert base64 to proper format for Anthropic
    const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, '');
    
    // Call Claude API
    const message = await anthropic.messages.create({
        model: "claude-3-haiku-20240307",
        max_tokens: 300,
        messages: [{
            role: "user",
            content: [
                {
                    type: "text",
                    text: prompt
                },
                {
                    type: "image",
                    source: {
                        type: "base64",
                        media_type: "image/jpeg",
                        data: base64Data
                    }
                }
            ]
        }]
    });
    
    return message.content[0].text;
}

async function analyzeWithOllama(image, detections) {
    try {
        // Prepare the prompt
        let prompt = `Analyze this image from a live camera feed. `;
        
        if (detections && detections.length > 0) {
            prompt += `TensorFlow.js detected: ${detections.map(d => `${d.class} (${d.confidence}%)`).join(', ')}. `;
            prompt += `What's happening in the scene? Any interesting details? Keep response to 2-3 sentences.`;
        } else {
            prompt += `What objects or activities do you see? Describe the setting briefly in 2-3 sentences.`;
        }
        
        // Convert base64 to proper format
        const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, '');
        
        // Validate base64 data size (minimum reasonable image size)
        if (base64Data.length < 1000) {
            throw new Error('Image data too small or invalid');
        }
        
        // Call Ollama API using the chat endpoint for vision models
        const response = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llava:7b',
                messages: [
                    {
                        role: 'user',
                        content: prompt,
                        images: [base64Data]
                    }
                ],
                stream: false
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`Ollama API error: ${response.status} - ${errorData.error || 'Unknown error'}`);
        }
        
        const data = await response.json();
        
        // Check if the response contains an error
        if (data.error) {
            throw new Error(data.error);
        }
        
        return data.message.content;
        
    } catch (error) {
        console.error('Ollama error:', error);
        
        // If image analysis fails, try text-only analysis based on detections
        if (detections && detections.length > 0) {
            try {
                const fallbackPrompt = `Based on TensorFlow.js object detection results from a live camera feed: ${detections.map(d => `${d.class} (${d.confidence}%)`).join(', ')}. Provide insights about what might be happening in this scene in 2-3 sentences.`;
                
                const fallbackResponse = await fetch('http://localhost:11434/api/chat', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model: 'llava:7b',
                        messages: [
                            {
                                role: 'user',
                                content: fallbackPrompt
                            }
                        ],
                        stream: false
                    })
                });
                
                if (fallbackResponse.ok) {
                    const fallbackData = await fallbackResponse.json();
                    return `[Text-only analysis] ${fallbackData.message.content}`;
                }
            } catch (fallbackError) {
                console.error('Fallback analysis also failed:', fallbackError);
            }
        }
        
        throw new Error(`Ollama unavailable. Make sure Ollama is running with a vision model (llava or llama3.2-vision). Error: ${error.message}`);
    }
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname)));

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        hasApiKey: !!process.env.ANTHROPIC_API_KEY
    });
});

// AI analysis endpoint
app.post('/api/analyze', async (req, res) => {
    try {
        const { image, detections, provider = 'claude' } = req.body;
        
        if (!image) {
            return res.status(400).json({ error: 'No image provided' });
        }
        
        let analysis;
        
        if (provider === 'claude') {
            if (!process.env.ANTHROPIC_API_KEY) {
                return res.status(500).json({ 
                    error: 'Claude API key not configured. Please add ANTHROPIC_API_KEY to your .env file.' 
                });
            }
            analysis = await analyzeWithClaude(image, detections);
        } else if (provider === 'ollama') {
            analysis = await analyzeWithOllama(image, detections);
        } else {
            return res.status(400).json({ error: 'Invalid provider. Use "claude" or "ollama".' });
        }
        
        res.json({ 
            analysis,
            detectionCount: detections?.length || 0,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Claude API error:', error);
        
        // Provide specific error messages based on the error type
        let errorMessage = 'Failed to analyze image with Claude';
        
        if (error.status === 401) {
            errorMessage = 'Invalid Claude API key. Please check your ANTHROPIC_API_KEY.';
        } else if (error.status === 429) {
            errorMessage = 'Rate limit exceeded. Please wait a moment before trying again.';
        } else if (error.status === 400) {
            errorMessage = 'Invalid request format. Please try again.';
        } else if (error.message?.includes('network') || error.code === 'ECONNREFUSED') {
            errorMessage = 'Network error. Please check your internet connection.';
        }
        
        res.status(error.status || 500).json({ 
            error: errorMessage,
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({ 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Live Object Detection Server running on http://localhost:${PORT}`);
    console.log(`📱 Open http://localhost:${PORT} in your mobile browser`);
    console.log(`🔑 Claude API Key: ${process.env.ANTHROPIC_API_KEY ? '✅ Configured' : '❌ Missing'}`);
    console.log(`🤖 Local AI: Ollama support added (requires running ollama with llava model)`);
    
    if (!process.env.ANTHROPIC_API_KEY) {
        console.log(`⚠️  Warning: Please add your Claude API key to .env file:`);
        console.log(`   ANTHROPIC_API_KEY=your_api_key_here`);
    }
    
    console.log(`\n🛠️  To use Ollama (local AI):`);
    console.log(`   1. Install: https://ollama.ai/download`);
    console.log(`   2. Run: ollama pull llava`);
    console.log(`   3. Or: ollama pull llama3.2-vision`);
    console.log(`   4. Select "Ollama (Local)" in the app`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    process.exit(0);
});

module.exports = app;