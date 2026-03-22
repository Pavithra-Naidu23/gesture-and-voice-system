// config.js - API Key Configuration for GVS
// Note: In production, load these from environment variables or secure storage
// For client-side apps, API keys are exposed - use server-side proxy for security

const config = {
    localStorageKey: 'touchless-tech-openai-key',

    // API Keys (replace with actual keys from .env file)
    apiKey: 'your_api_key_here', // From .env API_KEY
    voiceApiKey: 'your_voice_api_key_here', // From .env VOICE_API_KEY
    gestureApiKey: 'your_gesture_api_key_here', // From .env GESTURE_API_KEY

    // API Endpoints (example)
    voiceApiEndpoint: 'https://api.example.com/voice',
    gestureApiEndpoint: 'https://api.example.com/gesture',

    // Function to get API key securely (placeholder)
    getApiKey: function(service) {
        const browserStoredKey =
            typeof window !== 'undefined' && window.localStorage
                ? window.localStorage.getItem(this.localStorageKey)
                : '';

        switch(service) {
            case 'voice':
                return browserStoredKey || this.voiceApiKey;
            case 'gesture':
                return this.gestureApiKey;
            default:
                return browserStoredKey || this.apiKey;
        }
    },

    // Function to connect to API (example implementation)
    connectToApi: async function(service, data) {
        const apiKey = this.getApiKey(service);
        const endpoint = service === 'voice' ? this.voiceApiEndpoint : this.gestureApiEndpoint;

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Connection Error:', error);
            return null;
        }
    }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = config;
} else {
    window.config = config;
}
