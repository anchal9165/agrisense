/* ==================  AgriSense Configuration  ================== */
/* Load environment variables from .env file or Vercel environment */

// Function to load environment variables from .env file or environment
async function loadEnvConfig() {
    try {
        // First, try to load from .env file (for local development)
        const response = await fetch('.env');
        if (response.ok) {
            const envText = await response.text();
            const envConfig = {};
            
            // Parse .env file
            envText.split('\n').forEach(line => {
                line = line.trim();
                
                // Skip empty lines and comments
                if (!line || line.startsWith('#')) {
                    return;
                }
                
                // Parse key=value pairs
                const equalIndex = line.indexOf('=');
                if (equalIndex > 0) {
                    const key = line.substring(0, equalIndex).trim();
                    const value = line.substring(equalIndex + 1).trim();
                    envConfig[key] = value;
                }
            });
            
            console.log('✅ Configuration loaded from .env file (local)');
            return envConfig;
        }
    } catch (error) {
        console.log('ℹ️ .env file not found, using default configuration');
    }
    
    // If .env file doesn't exist (production/Vercel), return default values
    // These will be overridden by Vercel environment variables if set
    return {
        THINGSPEAK_CHANNEL_ID: '3063153',
        THINGSPEAK_API_KEY: 'ONZRZ6M3VGS83GQL',
        UPDATE_INTERVAL: '30000',
        AUTO_REFRESH_ENABLED: 'true'
    };
}

// Export configuration loader
window.loadEnvConfig = loadEnvConfig;
