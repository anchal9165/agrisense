/* ==================  AgriSense Dashboard - Direct ThingSpeak Integration  ================== */

// Authentication check removed - direct access to dashboard

// Request notification permission on page load (ONLY ONCE EVER)
if ('Notification' in window) {
    const permissionAsked = localStorage.getItem('agrisense-notification-asked');
    
    // If we already asked, don't ask again!
    if (permissionAsked !== 'yes') {
        const currentPermission = Notification.permission;
        
        if (currentPermission === 'granted') {
            console.log('✅ Notifications already enabled');
            localStorage.setItem('agrisense-notification-asked', 'yes');
        } else if (currentPermission === 'denied') {
            console.log('⛔ Notifications blocked');
            localStorage.setItem('agrisense-notification-asked', 'yes');
        } else if (currentPermission === 'default') {
            // Ask ONLY ONCE
            setTimeout(() => {
                Notification.requestPermission().then(permission => {
                    localStorage.setItem('agrisense-notification-asked', 'yes'); // Mark as asked
                    
                    if (permission === 'granted') {
                        console.log('✅ Notifications enabled!');
                        new Notification('🌱 AgriSense Active', {
                            body: 'You will receive sensor alerts',
                            icon: '/icon-192.png',
                            tag: 'welcome'
                        });
                    }
                });
            }, 2000);
        }
    } else {
        console.log('ℹ️ Notification permission already handled');
    }
}

// Direct ThingSpeak Configuration - Now loaded from .env file
let THINGSPEAK_API_KEY = 'ONZRZ6M3VGS83GQL';  // Default READ API Key
let THINGSPEAK_CHANNEL_ID = '3063153';  // Default Channel ID
let UPDATE_INTERVAL = 30000; // Default 30 seconds

// Load configuration from .env file
async function loadConfiguration() {
    if (typeof window.loadEnvConfig === 'function') {
        try {
            const config = await window.loadEnvConfig();
            THINGSPEAK_API_KEY = config.THINGSPEAK_API_KEY || THINGSPEAK_API_KEY;
            THINGSPEAK_CHANNEL_ID = config.THINGSPEAK_CHANNEL_ID || THINGSPEAK_CHANNEL_ID;
            UPDATE_INTERVAL = parseInt(config.UPDATE_INTERVAL) || UPDATE_INTERVAL;
            
            console.log('✅ Configuration loaded from .env file');
            console.log('Channel ID:', THINGSPEAK_CHANNEL_ID);
            console.log('Update Interval:', UPDATE_INTERVAL / 1000, 'seconds');
        } catch (error) {
            console.warn('⚠️ Using default configuration:', error);
        }
    }
}

// ThingSpeak Configuration
const THINGSPEAK_CONFIG = {
    baseUrl: 'https://api.thingspeak.com',
    maxRetries: 3,
    retryDelay: 2000,
    timeout: 10000
};

// Debug mode - set to true to see detailed logs
const DEBUG_MODE = true;

if (DEBUG_MODE) {
    console.log('🌱 AgriSense Dashboard Loading...');
    console.log('API Configuration:', {
        channelId: THINGSPEAK_CHANNEL_ID,
        apiKey: THINGSPEAK_API_KEY
    });
}

// Direct function to fetch and display ThingSpeak data (optimized)
async function fetchAndDisplayData() {
    console.log('🔄 Fetching ThingSpeak data...');
    console.log('Channel ID:', THINGSPEAK_CHANNEL_ID);
    console.log('API Key:', THINGSPEAK_API_KEY);
    
    // Check if DOM elements exist
    const elements = {
        'soilMoistureValue': document.getElementById('soilMoistureValue'),
        'temperatureValue': document.getElementById('temperatureValue'),
        'humidityValue': document.getElementById('humidityValue'),
        'lightValue': document.getElementById('lightValue'),
        'lastUpdate': document.getElementById('lastUpdate'),
        'connectionStatus': document.getElementById('connectionStatus')
    };
    
    console.log('🔍 DOM Elements Check:');
    Object.keys(elements).forEach(key => {
        console.log(`${key}:`, elements[key] ? 'Found' : 'Not Found');
    });
    
    const loadingEl = document.getElementById('loadingIndicator');
    
    try {
        // Show loading only on first load
        const moistureEl = document.getElementById('soilMoistureValue');
        if (loadingEl && (!moistureEl || moistureEl.textContent === '--')) {
            loadingEl.style.display = 'block';
            console.log('⏳ Showing loading indicator...');
        }
        
        const url = `https://api.thingspeak.com/channels/${THINGSPEAK_CHANNEL_ID}/feeds/last.json?api_key=${THINGSPEAK_API_KEY}`;
        console.log('📡 Request URL:', url);
        
        const response = await fetch(url);
        console.log('📥 Response status:', response.status, response.statusText);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('✅ Data received:', data);
        
        // Check if data is valid
        if (!data || !data.created_at) {
            const statusEl = document.getElementById('connectionStatus');
            if (statusEl) {
                statusEl.textContent = 'Waiting for data...';
                statusEl.className = 'font-medium text-yellow-600';
            }
            if (loadingEl) loadingEl.style.display = 'none';
            return;
        }
        
        // Parse sensor values
        const moisture = parseFloat(data.field1 || 0);
        const temperature = parseFloat(data.field2 || 0);
        const humidity = parseFloat(data.field3 || 0);
        const light = parseFloat(data.field4 || 0);
        
        // Batch DOM updates for better performance
        requestAnimationFrame(() => {
            // Update values
            const tempEl = document.getElementById('temperatureValue');
            const humidityElVal = document.getElementById('humidityValue');
            const lightEl = document.getElementById('lightValue');
            
            if (moistureEl) moistureEl.textContent = moisture.toFixed(2);
            if (tempEl) tempEl.textContent = temperature.toFixed(2);
            if (humidityElVal) humidityElVal.textContent = humidity.toFixed(2);
            if (lightEl) lightEl.textContent = light.toFixed(2);
            
            // Update progress bars
            const moistureProgress = document.getElementById('soilMoistureProgress');
            const tempProgress = document.getElementById('temperatureProgress');
            const humidityProgress = document.getElementById('humidityProgress');
            const lightProgress = document.getElementById('lightProgress');
            
            if (moistureProgress) moistureProgress.style.width = Math.min(moisture, 100) + '%';
            if (tempProgress) tempProgress.style.width = Math.min((temperature / 50 * 100), 100) + '%';
            if (humidityProgress) humidityProgress.style.width = Math.min(humidity, 100) + '%';
            if (lightProgress) lightProgress.style.width = Math.min((light / 10000 * 100), 100) + '%';
            
            // Update timestamp
            const timeString = new Date(data.created_at).toLocaleTimeString();
            const lastUpdateEl = document.getElementById('lastUpdate');
            if (lastUpdateEl) lastUpdateEl.textContent = timeString;
            
            // Update all last update times
            ['lastUpdateMoisture', 'lastUpdateTemperature', 'lastUpdateHumidity', 'lastUpdateLight'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = timeString;
            });
            
            // Update connection status
            const statusEl = document.getElementById('connectionStatus');
            if (statusEl) {
                statusEl.textContent = 'Connected';
                statusEl.className = 'font-medium text-green-600';
            }
        });
        
        // Update Trends page statistics if present
        updateTrendsStatistics(moisture, temperature, humidity, light);
        
        // Store data for export
        storeDataForExport(moisture, temperature, humidity, light, new Date(data.created_at).toLocaleString());
        
        // Hide loading
        if (loadingEl) loadingEl.style.display = 'none';
        
    } catch (error) {
        console.error('❌ Error fetching data:', error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack,
            url: `https://api.thingspeak.com/channels/${THINGSPEAK_CHANNEL_ID}/feeds/last.json`
        });
        
        // Show user-friendly error
        showToast('⚠️ Error loading sensor data: ' + error.message, 'error');
        
        // Hide loading
        if (loadingEl) loadingEl.style.display = 'none';
        
        // Update status to show error
        const statusEl = document.getElementById('connectionStatus');
        if (statusEl) {
            statusEl.textContent = 'Error: ' + error.message;
            statusEl.className = 'font-medium text-red-600';
        }
    }
}

// Manual function to test ThingSpeak API directly
async function testThingSpeakAPI() {
    console.log('🧪 Testing ThingSpeak API connection...');
    
    try {
        const testUrl = `https://api.thingspeak.com/channels/${THINGSPEAK_CHANNEL_ID}/feeds/last.json?api_key=${THINGSPEAK_API_KEY}`;
        console.log('📡 Testing URL:', testUrl);
        
        const response = await fetch(testUrl);
        console.log('📥 Test response:', response.status, response.statusText);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('✅ Test successful! Data:', data);
        
        alert(`✅ ThingSpeak API Test Successful!

Channel: ${THINGSPEAK_CHANNEL_ID}
Status: ${response.status} ${response.statusText}
Data fields: ${Object.keys(data).join(', ')}`);
        
        return data;
    } catch (error) {
        console.error('❌ ThingSpeak API Test Failed:', error);
        alert(`❌ ThingSpeak API Test Failed!

Error: ${error.message}

Check console for details.`);
        throw error;
    }
}

// Manual function to trigger sensor readings update (purana wala)
window.manualSensorUpdate = async function() {
    console.log('🔄 Manually triggering sensor readings update');
    await fetchAndDisplayData();
    console.log('✅ Sensor readings update completed');
    showToast('🔄 Sensor data refreshed!');
};

// Update Trends page statistics
function updateTrendsStatistics(moisture, temperature, humidity, light) {
    // Update average values (for now, use current values as average)
    const avgTempEl = document.getElementById('avgTemp');
    const avgHumidityEl = document.getElementById('avgHumidity');
    const avgMoistureEl = document.getElementById('avgMoisture');
    const avgLightEl = document.getElementById('avgLight');
    
    if (avgTempEl) avgTempEl.textContent = temperature.toFixed(2);
    if (avgHumidityEl) avgHumidityEl.textContent = humidity.toFixed(2);
    if (avgMoistureEl) avgMoistureEl.textContent = moisture.toFixed(2);
    if (avgLightEl) avgLightEl.textContent = light.toFixed(2);
    
    // Update min/max values (for now, use current values)
    const minTempEl = document.getElementById('minTemp');
    const maxTempEl = document.getElementById('maxTemp');
    const minHumidityEl = document.getElementById('minHumidity');
    const maxHumidityEl = document.getElementById('maxHumidity');
    const minMoistureEl = document.getElementById('minMoisture');
    const maxMoistureEl = document.getElementById('maxMoisture');
    const minLightEl = document.getElementById('minLight');
    const maxLightEl = document.getElementById('maxLight');
    
    if (minTempEl) minTempEl.textContent = temperature.toFixed(2);
    if (maxTempEl) maxTempEl.textContent = temperature.toFixed(2);
    if (minHumidityEl) minHumidityEl.textContent = humidity.toFixed(2);
    if (maxHumidityEl) maxHumidityEl.textContent = humidity.toFixed(2);
    if (minMoistureEl) minMoistureEl.textContent = moisture.toFixed(2);
    if (maxMoistureEl) maxMoistureEl.textContent = moisture.toFixed(2);
    if (minLightEl) minLightEl.textContent = light.toFixed(2);
    if (maxLightEl) maxLightEl.textContent = light.toFixed(2);
    
    // Update charts if on trends page
    updateChartsIfNeeded(moisture, temperature, humidity, light);
}

// Chart storage
let trendsCharts = {
    moisture: null,
    temperature: null,
    humidity: null,
    light: null,
    allSensors: null
};

// Initialize charts for trends page
function initializeTrendsCharts() {
    // Check if we're on trends page
    if (!document.getElementById('moistureChart')) return;
    
    console.log('📊 Initializing charts...');
    
    // Moisture Chart
    const moistureCtx = document.getElementById('moistureChart');
    if (moistureCtx) {
        trendsCharts.moisture = new Chart(moistureCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Soil Moisture (%)',
                    data: [],
                    borderColor: '#0ea5e9',
                    backgroundColor: 'rgba(14, 165, 233, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        });
    }
    
    // Temperature Chart
    const tempCtx = document.getElementById('tempChart');
    if (tempCtx) {
        trendsCharts.temperature = new Chart(tempCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Temperature (°C)',
                    data: [],
                    borderColor: '#f97316',
                    backgroundColor: 'rgba(249, 115, 22, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: false
                    }
                }
            }
        });
    }
    
    // Humidity Chart
    const humidityCtx = document.getElementById('humidityChart');
    if (humidityCtx) {
        trendsCharts.humidity = new Chart(humidityCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Humidity (%)',
                    data: [],
                    borderColor: '#22c55e',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        });
    }
    
    // Light Chart
    const lightCtx = document.getElementById('lightChart');
    if (lightCtx) {
        trendsCharts.light = new Chart(lightCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Light Intensity (lux)',
                    data: [],
                    borderColor: '#eab308',
                    backgroundColor: 'rgba(234, 179, 8, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
    
    // All Sensors Chart
    const allSensorsCtx = document.getElementById('allSensorsChart');
    if (allSensorsCtx) {
        trendsCharts.allSensors = new Chart(allSensorsCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Moisture (%)',
                        data: [],
                        borderColor: '#0ea5e9',
                        backgroundColor: 'rgba(14, 165, 233, 0.1)',
                        tension: 0.4,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Temperature (°C)',
                        data: [],
                        borderColor: '#f97316',
                        backgroundColor: 'rgba(249, 115, 22, 0.1)',
                        tension: 0.4,
                        yAxisID: 'y1'
                    },
                    {
                        label: 'Humidity (%)',
                        data: [],
                        borderColor: '#22c55e',
                        backgroundColor: 'rgba(34, 197, 94, 0.1)',
                        tension: 0.4,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Light (lux)',
                        data: [],
                        borderColor: '#eab308',
                        backgroundColor: 'rgba(234, 179, 8, 0.1)',
                        tension: 0.4,
                        yAxisID: 'y2'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                scales: {
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Moisture/Humidity (%)'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Temperature (°C)'
                        },
                        grid: {
                            drawOnChartArea: false
                        }
                    },
                    y2: {
                        type: 'linear',
                        display: false,
                        position: 'right'
                    }
                }
            }
        });
    }
    
    console.log('✅ Charts initialized!');
}

// Update charts with new data (optimized)
function updateChartsIfNeeded(moisture, temperature, humidity, light) {
    // Only update if charts exist AND page is visible (performance optimization)
    if (!trendsCharts.moisture || document.hidden) return;
    
    const timeLabel = new Date().toLocaleTimeString();
    const maxDataPoints = 20; // Keep last 20 data points
    
    // Batch update for better performance
    requestAnimationFrame(() => {
        // Update each chart
        Object.keys(trendsCharts).forEach(chartKey => {
            const chart = trendsCharts[chartKey];
            if (!chart) return;
            
            // Add new label
            chart.data.labels.push(timeLabel);
            if (chart.data.labels.length > maxDataPoints) {
                chart.data.labels.shift();
            }
            
            // Update datasets based on chart type
            if (chartKey === 'moisture') {
                chart.data.datasets[0].data.push(moisture);
                if (chart.data.datasets[0].data.length > maxDataPoints) {
                    chart.data.datasets[0].data.shift();
                }
            } else if (chartKey === 'temperature') {
                chart.data.datasets[0].data.push(temperature);
                if (chart.data.datasets[0].data.length > maxDataPoints) {
                    chart.data.datasets[0].data.shift();
                }
            } else if (chartKey === 'humidity') {
                chart.data.datasets[0].data.push(humidity);
                if (chart.data.datasets[0].data.length > maxDataPoints) {
                    chart.data.datasets[0].data.shift();
                }
            } else if (chartKey === 'light') {
                chart.data.datasets[0].data.push(light);
                if (chart.data.datasets[0].data.length > maxDataPoints) {
                    chart.data.datasets[0].data.shift();
                }
            } else if (chartKey === 'allSensors') {
                // Update all datasets for combined chart
                chart.data.datasets[0].data.push(moisture);
                chart.data.datasets[1].data.push(temperature);
                chart.data.datasets[2].data.push(humidity);
                chart.data.datasets[3].data.push(light);
                
                chart.data.datasets.forEach(dataset => {
                    if (dataset.data.length > maxDataPoints) {
                        dataset.data.shift();
                    }
                });
            }
            
            chart.update('none'); // Update without animation for better performance
        });
    });
}

// Mobile menu handler
function initializeMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    const slideNavbar = document.getElementById('slide-navbar');
    const navbarOverlay = document.getElementById('navbar-overlay');
    
    if (mobileMenuToggle && slideNavbar && navbarOverlay) {
        mobileMenuToggle.addEventListener('click', function() {
            slideNavbar.classList.toggle('open');
            navbarOverlay.classList.toggle('open');
        });
        
        navbarOverlay.addEventListener('click', function() {
            slideNavbar.classList.remove('open');
            navbarOverlay.classList.remove('open');
        });
    }
}

// Auto-fetch when page loads (optimized)
window.addEventListener('DOMContentLoaded', async () => {
    if (DEBUG_MODE) console.log('🚀 Page loaded');
    
    // Load configuration from .env file first
    await loadConfiguration();
    
    // Load persisted data first (instant)
    loadPersistedData();
    
    // Display persisted alerts if on alerts page
    const alertContainer = document.getElementById('alertList');
    if (alertContainer && alertHistory.length > 0) {
        if (DEBUG_MODE) console.log(`🔔 Displaying ${alertHistory.length} alerts`);
        alertContainer.innerHTML = '';
        
        // Use document fragment for better performance
        const fragment = document.createDocumentFragment();
        
        alertHistory.slice().reverse().forEach(alert => {
            const alertDiv = document.createElement('div');
            const alertClass = alert.type === 'Critical' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200';
            const iconColor = alert.type === 'Critical' ? 'text-red-600' : 'text-yellow-600';
            
            alertDiv.className = `${alertClass} border rounded-xl p-4 mb-3`;
            alertDiv.innerHTML = `
                <div class="flex items-start">
                    <div class="p-2 rounded-lg ${iconColor} mr-3">
                        <i data-lucide="alert-triangle" class="w-5 h-5"></i>
                    </div>
                    <div class="flex-1">
                        <div class="flex items-center justify-between mb-1">
                            <h4 class="font-semibold text-gray-900">${alert.sensor}</h4>
                            <span class="text-xs ${iconColor} font-semibold">${alert.type}</span>
                        </div>
                        <p class="text-sm text-gray-700">${alert.message}</p>
                        <p class="text-xs text-gray-500 mt-1">${alert.timestamp}</p>
                    </div>
                </div>
            `;
            fragment.appendChild(alertDiv);
        });
        
        alertContainer.appendChild(fragment);
        
        if (typeof lucide !== 'undefined') lucide.createIcons();
        updateAlertStatistics();
    }
    
    // Initialize everything in order
    initializeMobileMenu();
    initializeTrendsCharts();
    initializeExportButtons();
    initializeThemeToggle();
    initializeSettingsFunctionality();
    initializePWAInstall();
    initializeConnectionStatus();
    
    // Fetch data immediately
    console.log('🔄 Fetching initial data...');
    fetchAndDisplayData();
    
    // Start auto-refresh
    startAutoRefresh();
});

// Initialize connection status monitoring
function initializeConnectionStatus() {
    const statusEl = document.getElementById('connectionStatus');
    if (!statusEl) return;
    
    // Update status on load
    updateConnectionStatus();
    
    // Listen for online/offline events
    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
    
    console.log('✅ Connection status monitoring initialized');
}

// Update connection status display
function updateConnectionStatus() {
    const statusEl = document.getElementById('connectionStatus');
    if (!statusEl) return;
    
    if (navigator.onLine) {
        statusEl.textContent = 'Online';
        statusEl.className = 'font-medium text-green-600';
        console.log('🌐 Internet: Connected');
    } else {
        statusEl.textContent = 'Offline';
        statusEl.className = 'font-medium text-red-600';
        console.log('📡 Internet: Disconnected');
    }
}

// Global variable for auto-refresh interval
let autoRefreshInterval = null;
let isPageVisible = true;

// Page visibility handler for performance
document.addEventListener('visibilitychange', function() {
    isPageVisible = !document.hidden;
    
    if (isPageVisible) {
        console.log('✅ Page visible - resuming updates');
        // Fetch immediately when page becomes visible
        fetchAndDisplayData();
    } else {
        console.log('⏸️ Page hidden - pausing updates');
    }
});

// Start auto-refresh with saved settings (optimized)
function startAutoRefresh() {
    // Clear existing interval if any
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }
    
    // Get saved update frequency or default to 5 seconds
    const updateFrequency = parseInt(localStorage.getItem('agrisense-update-frequency') || '5000');
    
    // Set new interval - only fetch if page is visible
    autoRefreshInterval = setInterval(() => {
        if (isPageVisible) {
            fetchAndDisplayData();
        }
    }, updateFrequency);
    
    console.log(`⏰ Auto-refresh: ${updateFrequency/1000}s`);
}

// Initialize settings functionality
function initializeSettingsFunctionality() {
    const updateFrequencySelect = document.getElementById('update-frequency');
    const dataRetentionSelect = document.getElementById('data-retention');
    const emailAlertsToggle = document.getElementById('emailAlerts');
    const smsAlertsToggle = document.getElementById('smsAlerts');
    const emailAddressInput = document.getElementById('emailAddress');
    const phoneNumberInput = document.getElementById('phoneNumber');
    const saveNotificationBtn = document.getElementById('saveNotificationSettings');
    
    // Load saved settings
    if (updateFrequencySelect) {
        const savedFrequency = localStorage.getItem('agrisense-update-frequency') || '5000';
        updateFrequencySelect.value = savedFrequency;
        
        // Handle change
        updateFrequencySelect.addEventListener('change', (e) => {
            const newFrequency = e.target.value;
            localStorage.setItem('agrisense-update-frequency', newFrequency);
            console.log(`✅ Update frequency changed to ${newFrequency/1000} seconds`);
            
            // Restart auto-refresh with new interval
            startAutoRefresh();
            
            // Show confirmation
            showToast(`Update frequency set to ${newFrequency/1000} seconds`);
        });
    }
    
    if (dataRetentionSelect) {
        const savedRetention = localStorage.getItem('agrisense-data-retention') || '7';
        dataRetentionSelect.value = savedRetention;
        
        // Handle change
        dataRetentionSelect.addEventListener('change', (e) => {
            const newRetention = e.target.value;
            localStorage.setItem('agrisense-data-retention', newRetention);
            console.log(`✅ Data retention changed to ${newRetention} days`);
            
            // Clean old data immediately
            cleanOldData();
            
            // Show confirmation
            showToast(`Data retention set to ${newRetention} days`);
        });
    }
    
    // Load notification settings
    if (emailAlertsToggle) {
        const emailEnabled = localStorage.getItem('agrisense-email-alerts') === 'true';
        emailAlertsToggle.checked = emailEnabled !== false; // Default true
    }
    
    if (smsAlertsToggle) {
        const smsEnabled = localStorage.getItem('agrisense-sms-alerts') === 'true';
        smsAlertsToggle.checked = smsEnabled;
    }
    
    if (emailAddressInput) {
        const savedEmail = localStorage.getItem('agrisense-email-address') || '';
        emailAddressInput.value = savedEmail;
    }
    
    if (phoneNumberInput) {
        const savedPhone = localStorage.getItem('agrisense-phone-number') || '';
        phoneNumberInput.value = savedPhone;
    }
    
    // Save notification settings
    if (saveNotificationBtn) {
        saveNotificationBtn.addEventListener('click', () => {
            const emailEnabled = emailAlertsToggle ? emailAlertsToggle.checked : false;
            const smsEnabled = smsAlertsToggle ? smsAlertsToggle.checked : false;
            const email = emailAddressInput ? emailAddressInput.value.trim() : '';
            const phone = phoneNumberInput ? phoneNumberInput.value.trim() : '';
            
            // Validation
            if (emailEnabled && !email) {
                showToast('Please enter email address', 'error');
                return;
            }
            
            if (smsEnabled && !phone) {
                showToast('Please enter phone number', 'error');
                return;
            }
            
            // Save to localStorage
            localStorage.setItem('agrisense-email-alerts', emailEnabled);
            localStorage.setItem('agrisense-sms-alerts', smsEnabled);
            localStorage.setItem('agrisense-email-address', email);
            localStorage.setItem('agrisense-phone-number', phone);
            
            console.log('✅ Notification settings saved');
            console.log(`Email Alerts: ${emailEnabled ? 'Enabled' : 'Disabled'} (${email})`);
            console.log(`SMS Alerts: ${smsEnabled ? 'Enabled' : 'Disabled'} (${phone})`);
            
            showToast('🔔 Notification settings saved successfully!');
        });
    }
    
    // Initial cleanup
    cleanOldData();
}

// Clean old data based on retention setting  
function cleanOldData() {
    const retentionDays = parseInt(localStorage.getItem('agrisense-data-retention') || '7');
    const cutoffTime = Date.now() - (retentionDays * 24 * 60 * 60 * 1000);
    
    console.log(`🔍 Checking data retention: ${retentionDays} days (cutoff: ${new Date(cutoffTime).toLocaleString()})`);
    
    // Clean historical data
    if (historicalData.length > 0) {
        const originalLength = historicalData.length;
        historicalData = historicalData.filter(entry => {
            // Parse timestamp and check if it's within retention period
            const entryTime = new Date(entry.timestamp).getTime();
            return entryTime > cutoffTime;
        });
        
        const removedCount = originalLength - historicalData.length;
        if (removedCount > 0) {
            console.log(`🗑️ Cleaned ${removedCount} old sensor data entries (older than ${retentionDays} days)`);
        }
    }
    
    // Clean alert history based on retention setting
    if (alertHistory.length > 0) {
        const originalLength = alertHistory.length;
        
        alertHistory = alertHistory.filter(alert => {
            // Try to parse timestamp - handle different formats
            let alertTime;
            
            if (typeof alert.timestamp === 'number') {
                // Already a timestamp
                alertTime = alert.timestamp;
            } else if (typeof alert.timestamp === 'string') {
                // Parse string timestamp
                alertTime = new Date(alert.timestamp).getTime();
            } else {
                // Invalid timestamp - keep the alert
                console.warn('⚠️ Invalid timestamp format:', alert.timestamp);
                return true;
            }
            
            // Check if valid timestamp
            if (isNaN(alertTime)) {
                console.warn('⚠️ Could not parse timestamp:', alert.timestamp);
                return true; // Keep if can't parse
            }
            
            const isRecent = alertTime > cutoffTime;
            
            if (!isRecent) {
                console.log(`🗑️ Removing alert from ${new Date(alertTime).toLocaleString()} (older than ${retentionDays} days)`);
            }
            
            return isRecent;
        });
        
        const removedCount = originalLength - alertHistory.length;
        if (removedCount > 0) {
            console.log(`✅ Cleaned ${removedCount} old alerts (retention: ${retentionDays} days, remaining: ${alertHistory.length})`);
            
            // Update alert display if on alerts page
            const alertContainer = document.getElementById('alertList');
            if (alertContainer) {
                // Refresh alert display
                alertContainer.innerHTML = '';
                if (alertHistory.length === 0) {
                    alertContainer.innerHTML = '<div class="text-center py-8 text-gray-500">No alerts yet.</div>';
                } else {
                    // Show remaining alerts
                    alertHistory.slice().reverse().forEach(alert => {
                        const alertDiv = document.createElement('div');
                        const alertClass = alert.type === 'Critical' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200';
                        const iconColor = alert.type === 'Critical' ? 'text-red-600' : 'text-yellow-600';
                        
                        alertDiv.className = `${alertClass} border rounded-xl p-4 mb-3`;
                        alertDiv.innerHTML = `
                            <div class="flex items-start">
                                <div class="p-2 rounded-lg ${iconColor} mr-3">
                                    <i data-lucide="alert-triangle" class="w-5 h-5"></i>
                                </div>
                                <div class="flex-1">
                                    <div class="flex items-center justify-between mb-1">
                                        <h4 class="font-semibold text-gray-900">${alert.sensor}</h4>
                                        <span class="text-xs ${iconColor} font-semibold">${alert.type}</span>
                                    </div>
                                    <p class="text-sm text-gray-700">${alert.message}</p>
                                    <p class="text-xs text-gray-500 mt-1">${alert.timestamp}</p>
                                </div>
                            </div>
                        `;
                        alertContainer.appendChild(alertDiv);
                    });
                    
                    if (typeof lucide !== 'undefined') lucide.createIcons();
                }
                
                // Update statistics
                updateAlertStatistics();
            }
            
            // Show toast notification
            showToast(`Cleaned ${removedCount} old alerts (retention: ${retentionDays} days)`);
        } else {
            console.log(`✅ No old alerts to clean (retention: ${retentionDays} days, total: ${alertHistory.length})`);
        }
    }
}

// Show toast notification
function showToast(message) {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) return;
    
    const toast = document.createElement('div');
    toast.className = 'bg-primary-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center';
    toast.innerHTML = `
        <i data-lucide="check-circle" class="w-5 h-5 mr-2"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Initialize icons
    if (typeof lucide !== 'undefined') lucide.createIcons();
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// PWA Install Prompt
let deferredPrompt;

function initializePWAInstall() {
    // Listen for install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        console.log('📥 PWA: Install prompt available');
        
        // Show install banner after 5 seconds
        setTimeout(() => {
            showInstallBanner();
        }, 5000);
    });
    
    // Listen for app installed
    window.addEventListener('appinstalled', () => {
        console.log('✅ PWA: App installed successfully!');
        deferredPrompt = null;
        showToast('🎉 AgriSense app installed! Check your home screen.');
    });
}

// Show install banner
function showInstallBanner() {
    // Don't show if already dismissed or installed
    if (!deferredPrompt || localStorage.getItem('pwa-install-dismissed') === 'true') {
        return;
    }
    
    const banner = document.createElement('div');
    banner.id = 'pwaInstallBanner';
    banner.className = 'fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-2xl shadow-2xl p-5 z-50 animate-bounce';
    banner.innerHTML = `
        <div class="flex items-start">
            <div class="flex-shrink-0 p-2 bg-white bg-opacity-20 rounded-lg">
                <i data-lucide="smartphone" class="w-6 h-6"></i>
            </div>
            <div class="ml-4 flex-1">
                <h3 class="font-bold text-lg mb-1">🌱 Install AgriSense App</h3>
                <p class="text-sm text-white text-opacity-90 mb-3">Get quick access to your farm data. Install our app for offline access and faster loading!</p>
                <div class="flex gap-2">
                    <button id="pwaInstallBtn" class="px-4 py-2 bg-white text-primary-600 font-semibold rounded-lg hover:bg-opacity-90 transition-all">
                        📥 Install Now
                    </button>
                    <button id="pwaDismissBtn" class="px-4 py-2 bg-white bg-opacity-20 text-white font-semibold rounded-lg hover:bg-opacity-30 transition-all">
                        Later
                    </button>
                </div>
            </div>
            <button id="pwaCloseBtn" class="ml-2 text-white hover:text-opacity-70">
                <i data-lucide="x" class="w-5 h-5"></i>
            </button>
        </div>
    `;
    
    document.body.appendChild(banner);
    
    // Initialize icons
    if (typeof lucide !== 'undefined') lucide.createIcons();
    
    // Install button
    document.getElementById('pwaInstallBtn').addEventListener('click', async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            console.log(`📥 PWA: Install ${outcome}`);
            deferredPrompt = null;
            banner.remove();
        }
    });
    
    // Dismiss button (temporary)
    document.getElementById('pwaDismissBtn').addEventListener('click', () => {
        banner.remove();
    });
    
    // Close button (permanent dismiss)
    document.getElementById('pwaCloseBtn').addEventListener('click', () => {
        localStorage.setItem('pwa-install-dismissed', 'true');
        banner.remove();
    });
}

// Theme toggle functionality
function initializeThemeToggle() {
    const lightThemeBtn = document.getElementById('light-theme-btn');
    const darkThemeBtn = document.getElementById('dark-theme-btn');
    
    // Load saved theme or default to light - ALWAYS APPLY ON PAGE LOAD
    const savedTheme = localStorage.getItem('agrisense-theme') || 'light';
    applyTheme(savedTheme);
    console.log(`🎨 Theme loaded: ${savedTheme}`);
    
    if (lightThemeBtn) {
        lightThemeBtn.addEventListener('click', () => {
            applyTheme('light');
            localStorage.setItem('agrisense-theme', 'light');
            console.log('✅ Light theme activated');
        });
    }
    
    if (darkThemeBtn) {
        darkThemeBtn.addEventListener('click', () => {
            applyTheme('dark');
            localStorage.setItem('agrisense-theme', 'dark');
            console.log('✅ Dark theme activated');
        });
    }
}

// Apply theme to page
function applyTheme(theme) {
    const lightBtn = document.getElementById('light-theme-btn');
    const darkBtn = document.getElementById('dark-theme-btn');
    
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        document.documentElement.classList.add('dark');
        
        // Update button styles
        if (lightBtn) {
            lightBtn.className = 'flex-1 py-3 px-4 rounded-lg border-2 border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors';
        }
        if (darkBtn) {
            darkBtn.className = 'flex-1 py-3 px-4 rounded-lg border-2 border-primary-500 bg-primary-50 text-primary-700 font-medium hover:bg-primary-100 transition-colors';
        }
    } else {
        document.body.classList.remove('dark-mode');
        document.documentElement.classList.remove('dark');
        
        // Update button styles
        if (lightBtn) {
            lightBtn.className = 'flex-1 py-3 px-4 rounded-lg border-2 border-primary-500 bg-primary-50 text-primary-700 font-medium hover:bg-primary-100 transition-colors';
        }
        if (darkBtn) {
            darkBtn.className = 'flex-1 py-3 px-4 rounded-lg border-2 border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors';
        }
    }
}

// Make function globally available for manual refresh button
window.manualSensorUpdate = fetchAndDisplayData;

// Data storage for export
let historicalData = [];
let alertHistory = [];

// Load persisted data on page load (optimized)
function loadPersistedData() {
    try {
        const savedData = localStorage.getItem('agrisense-historical-data');
        if (savedData) {
            historicalData = JSON.parse(savedData);
            if (DEBUG_MODE) console.log(`💾 Loaded ${historicalData.length} data points`);
        }
        
        const savedAlerts = localStorage.getItem('agrisense-alert-history');
        if (savedAlerts) {
            alertHistory = JSON.parse(savedAlerts);
            if (DEBUG_MODE) console.log(`🔔 Loaded ${alertHistory.length} alerts`);
        }
    } catch (e) {
        console.warn('⚠️ Could not load persisted data:', e);
        historicalData = [];
        alertHistory = [];
    }
}

// Store data for export when fetched
function storeDataForExport(moisture, temperature, humidity, light, timestamp) {
    historicalData.push({
        timestamp: timestamp,
        moisture: moisture,
        temperature: temperature,
        humidity: humidity,
        light: light
    });
    
    // Keep only last 100 entries
    if (historicalData.length > 100) {
        historicalData.shift();
    }
    
    // Persist to localStorage for smooth navigation
    try {
        localStorage.setItem('agrisense-historical-data', JSON.stringify(historicalData));
    } catch (e) {
        console.warn('⚠️ Could not save to localStorage:', e);
    }
    
    // Check and generate alerts
    checkAndGenerateAlerts(moisture, temperature, humidity, light, timestamp);
}

// Check sensor values and generate alerts
function checkAndGenerateAlerts(moisture, temperature, humidity, light, timestamp) {
    const alerts = [];
    
    // Get Alert Management settings from localStorage
    const moistureAlertsEnabled = localStorage.getItem('alert-moisture-enabled') !== 'false'; // Default: true
    const tempAlertsEnabled = localStorage.getItem('alert-temperature-enabled') !== 'false'; // Default: true
    const humidityAlertsEnabled = localStorage.getItem('alert-humidity-enabled') !== 'false'; // Default: true
    const lightAlertsEnabled = localStorage.getItem('alert-light-enabled') !== 'false'; // Default: true
    
    // Soil Moisture alerts (only if enabled)
    if (moistureAlertsEnabled) {
        if (moisture < 20) {
            alerts.push({
                type: 'Critical',
                sensor: 'Soil Moisture',
                message: `Low moisture detected: ${moisture.toFixed(2)}% (Below 20%)`,
                value: moisture,
                timestamp: timestamp
            });
        } else if (moisture > 80) {
            alerts.push({
                type: 'Warning',
                sensor: 'Soil Moisture',
                message: `High moisture detected: ${moisture.toFixed(2)}% (Above 80%)`,
                value: moisture,
                timestamp: timestamp
            });
        }
    }
    
    // Temperature alerts (only if enabled)
    if (tempAlertsEnabled) {
        if (temperature < 10) {
            alerts.push({
                type: 'Critical',
                sensor: 'Temperature',
                message: `Low temperature: ${temperature.toFixed(2)}°C (Below 10°C)`,
                value: temperature,
                timestamp: timestamp
            });
        } else if (temperature > 35) {
            alerts.push({
                type: 'Critical',
                sensor: 'Temperature',
                message: `High temperature: ${temperature.toFixed(2)}°C (Above 35°C)`,
                value: temperature,
                timestamp: timestamp
            });
        } else if (temperature < 15 || temperature > 30) {
            alerts.push({
                type: 'Warning',
                sensor: 'Temperature',
                message: `Temperature out of optimal range: ${temperature.toFixed(2)}°C`,
                value: temperature,
                timestamp: timestamp
            });
        }
    }
    
    // Humidity alerts (only if enabled)
    if (humidityAlertsEnabled) {
        if (humidity < 30) {
            alerts.push({
                type: 'Warning',
                sensor: 'Humidity',
                message: `Low humidity: ${humidity.toFixed(2)}% (Below 30%)`,
                value: humidity,
                timestamp: timestamp
            });
        } else if (humidity > 80) {
            alerts.push({
                type: 'Warning',
                sensor: 'Humidity',
                message: `High humidity: ${humidity.toFixed(2)}% (Above 80%)`,
                value: humidity,
                timestamp: timestamp
            });
        }
    }
    
    // Light alerts (only if enabled) - currently no light threshold checks
    // Add light intensity thresholds here if needed in future
    
    // Store alerts in history (prevent duplicates)
    alerts.forEach(alert => {
        // Check if similar alert already exists in last 5 alerts
        const recentAlerts = alertHistory.slice(-5);
        const isDuplicate = recentAlerts.some(existing => 
            existing.sensor === alert.sensor && 
            existing.type === alert.type &&
            Math.abs(existing.value - alert.value) < 1 // Similar value
        );
        
        if (!isDuplicate) {
            alertHistory.push(alert);
        }
    });
    
    // Keep only last 50 alerts to avoid duplicates
    if (alertHistory.length > 50) {
        alertHistory = alertHistory.slice(-50);
    }
    
    // Persist alerts to localStorage
    try {
        localStorage.setItem('agrisense-alert-history', JSON.stringify(alertHistory));
    } catch (e) {
        console.warn('⚠️ Could not save alerts to localStorage:', e);
    }
    
    // Display alerts on page if present (only new ones)
    if (alerts.length > 0) {
        // Send notifications based on auth type
        const authType = localStorage.getItem('agrisense-auth-type');
        
        alerts.forEach(alert => {
            // Send browser notification for all alerts (mobile & desktop)
            sendBrowserNotification(alert);
            
            // Only send email/SMS for critical alerts
            if (alert.type === 'Critical') {
                if (authType === 'email') {
                    // Email alert for email users
                    const userEmail = localStorage.getItem('agrisense-user-email');
                    if (userEmail) {
                        sendEmailAlert(alert, userEmail);
                    }
                } else if (authType === 'phone') {
                    // SMS alert for phone users
                    const userPhone = localStorage.getItem('agrisense-user-phone');
                    if (userPhone) {
                        sendSMSAlert(alert, userPhone);
                    }
                }
            }
        });
        
        displayAlertsOnPage(alerts.filter((alert, index) => {
            const recentAlerts = alertHistory.slice(-5);
            return !recentAlerts.some(existing => 
                existing.sensor === alert.sensor && 
                existing.type === alert.type
            );
        }));
        updateAlertStatistics();
    }
}

// Send alert notifications (Email & SMS)
function sendAlertNotifications(alert) {
    // Get notification settings
    const emailEnabled = localStorage.getItem('agrisense-email-alerts') === 'true';
    const smsEnabled = localStorage.getItem('agrisense-sms-alerts') === 'true';
    const emailAddress = localStorage.getItem('agrisense-email-address') || '';
    const phoneNumber = localStorage.getItem('agrisense-phone-number') || '';
    
    // Only send for critical alerts
    if (alert.type !== 'Critical') return;
    
    // Send Email Alert
    if (emailEnabled && emailAddress && typeof emailjs !== 'undefined') {
        sendEmailAlert(alert, emailAddress);
    }
    
    // Send SMS Alert
    if (smsEnabled && phoneNumber) {
        sendSMSAlert(alert, phoneNumber);
    }
}

/* ==================  Browser Push Notification  ================== */

// Browser Push Notification (Works on Mobile & Desktop)
function sendBrowserNotification(alert) {
    // Check if browser supports notifications
    if (!('Notification' in window)) {
        console.log('❌ Browser does not support notifications');
        return;
    }
    
    // Check permission
    if (Notification.permission === 'granted') {
        // Emoji based on sensor
        const sensorEmoji = {
            'Soil Moisture': '💧',
            'Temperature': '🌡️',
            'Humidity': '☁️',
            'Light': '☀️'
        };
        
        const emoji = sensorEmoji[alert.sensor] || '🚨';
        
        // Create notification
        const notification = new Notification(`${emoji} ${alert.type}: ${alert.sensor}`, {
            body: `${alert.message}\n\nCurrent: ${alert.value}`,
            icon: '/icon-192.png',
            badge: '/icon-192.png',
            tag: `alert-${alert.sensor}`,
            requireInteraction: alert.type === 'Critical', // Stay for critical
            vibrate: [200, 100, 200], // Vibration for mobile
            timestamp: new Date().getTime(),
            data: {
                sensor: alert.sensor,
                value: alert.value,
                type: alert.type
            }
        });
        
        // Click handler - focus window
        notification.onclick = function(event) {
            event.preventDefault();
            window.focus();
            notification.close();
        };
        
        // Auto-close after 10 seconds for non-critical
        if (alert.type !== 'Critical') {
            setTimeout(() => notification.close(), 10000);
        }
        
        console.log(`🔔 Browser notification sent: ${alert.sensor}`);
    } else if (Notification.permission === 'default') {
        // Request permission
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                sendBrowserNotification(alert); // Retry
            }
        });
    }
}

/* ==================  Email & SMS Alert Functions  ================== */

// Send Email using EmailJS
function sendEmailAlert(alert, email) {
    // EmailJS template parameters
    const templateParams = {
        to_email: email,
        alert_type: alert.type,
        sensor_name: alert.sensor,
        alert_message: alert.message,
        sensor_value: alert.value.toFixed(2),
        timestamp: alert.timestamp,
        dashboard_link: window.location.origin
    };
    
    // Send email using EmailJS
    // Replace 'YOUR_SERVICE_ID' and 'YOUR_TEMPLATE_ID' with your EmailJS IDs
    emailjs.send('YOUR_SERVICE_ID', 'YOUR_TEMPLATE_ID', templateParams)
        .then(function(response) {
            console.log('✅ Email alert sent successfully!', response.status, response.text);
        }, function(error) {
            console.error('❌ Failed to send email alert:', error);
        });
}

// Send SMS using Twilio API (FREE Trial - $15 credit)
function sendSMSAlert(alert, phone) {
    // Twilio credentials - Get FREE $15 credit at https://www.twilio.com/try-twilio
    const TWILIO_ACCOUNT_SID = 'YOUR_TWILIO_ACCOUNT_SID';  // From Twilio Console
    const TWILIO_AUTH_TOKEN = 'YOUR_TWILIO_AUTH_TOKEN';    // From Twilio Console
    const TWILIO_PHONE_NUMBER = 'YOUR_TWILIO_PHONE';       // Your Twilio phone number
    
    // Create SMS message
    const message = `AgriSense Alert: ${alert.sensor} - ${alert.message}`;
    
    // Twilio API endpoint
    const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;
    
    // Prepare form data
    const formData = new URLSearchParams();
    formData.append('To', phone);
    formData.append('From', TWILIO_PHONE_NUMBER);
    formData.append('Body', message);
    
    // Send SMS via Twilio
    fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': 'Basic ' + btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`),
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.sid) {
            console.log('✅ SMS alert sent successfully!', data.sid);
        } else {
            console.error('❌ Failed to send SMS alert:', data);
        }
    })
    .catch(error => {
        console.error('❌ SMS API error:', error);
    });
}

// Display alerts on alerts page (simple version)
function displayAlertsOnPage(newAlerts) {
    const alertContainer = document.getElementById('alertList');
    if (!alertContainer) return;
    
    // Only add NEW alerts to avoid duplicates
    newAlerts.forEach(alert => {
        const alertDiv = document.createElement('div');
        const alertClass = alert.type === 'Critical' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200';
        const iconColor = alert.type === 'Critical' ? 'text-red-600' : 'text-yellow-600';
        
        alertDiv.className = `${alertClass} border rounded-xl p-4 mb-3`;
        alertDiv.innerHTML = `
            <div class="flex items-start">
                <div class="p-2 rounded-lg ${iconColor} mr-3">
                    <i data-lucide="alert-triangle" class="w-5 h-5"></i>
                </div>
                <div class="flex-1">
                    <div class="flex items-center justify-between mb-1">
                        <h4 class="font-semibold text-gray-900">${alert.sensor}</h4>
                        <span class="text-xs ${iconColor} font-semibold">${alert.type}</span>
                    </div>
                    <p class="text-sm text-gray-700">${alert.message}</p>
                    <p class="text-xs text-gray-500 mt-1">${alert.timestamp}</p>
                </div>
            </div>
        `;
        
        // Add to top of list
        alertContainer.insertBefore(alertDiv, alertContainer.firstChild);
    });
    
    // Initialize Lucide icons
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// Clear all alert history
function clearAllAlertHistory() {
    if (confirm('Are you sure you want to clear all alert history?')) {
        alertHistory = [];
        
        // Clear from localStorage
        try {
            localStorage.removeItem('agrisense-alert-history');
            console.log('🗑️ Alert history cleared from storage');
        } catch (e) {
            console.warn('⚠️ Could not clear localStorage:', e);
        }
        
        const alertContainer = document.getElementById('alertList');
        if (alertContainer) {
            alertContainer.innerHTML = '<div class="text-center py-8 text-gray-500">No alerts yet.</div>';
        }
        updateAlertStatistics();
        console.log('✅ Alert history cleared');
        showToast('🗑️ All alerts cleared');
    }
}

// Add event listener for Clear button
window.addEventListener('DOMContentLoaded', function() {
    const clearBtn = document.getElementById('clearAlertsBtn');
    if (clearBtn) {
        clearBtn.addEventListener('click', clearAllAlertHistory);
        console.log('✅ Clear alerts button initialized');
    }
    
    // Initialize Alert Management toggles
    initializeAlertManagement();
});

// Initialize Alert Management toggles
function initializeAlertManagement() {
    // Get all toggle switches (correct IDs from alerts.html)
    const moistureToggle = document.getElementById('moistureAlerts');
    const tempToggle = document.getElementById('tempAlerts');
    const humidityToggle = document.getElementById('humidityAlerts');
    const lightToggle = document.getElementById('lightAlerts');
    
    // Load saved states (default: all enabled)
    if (moistureToggle) {
        const saved = localStorage.getItem('alert-moisture-enabled');
        moistureToggle.checked = saved !== 'false'; // Default true
        
        moistureToggle.addEventListener('change', function() {
            localStorage.setItem('alert-moisture-enabled', this.checked);
            console.log(`🌱 Soil Moisture alerts: ${this.checked ? 'ON' : 'OFF'}`);
            showToast(`Soil Moisture alerts ${this.checked ? 'enabled' : 'disabled'}`);
        });
    }
    
    if (tempToggle) {
        const saved = localStorage.getItem('alert-temperature-enabled');
        tempToggle.checked = saved !== 'false'; // Default true
        
        tempToggle.addEventListener('change', function() {
            localStorage.setItem('alert-temperature-enabled', this.checked);
            console.log(`🌡️ Temperature alerts: ${this.checked ? 'ON' : 'OFF'}`);
            showToast(`Temperature alerts ${this.checked ? 'enabled' : 'disabled'}`);
        });
    }
    
    if (humidityToggle) {
        const saved = localStorage.getItem('alert-humidity-enabled');
        humidityToggle.checked = saved !== 'false'; // Default true
        
        humidityToggle.addEventListener('change', function() {
            localStorage.setItem('alert-humidity-enabled', this.checked);
            console.log(`💧 Humidity alerts: ${this.checked ? 'ON' : 'OFF'}`);
            showToast(`Humidity alerts ${this.checked ? 'enabled' : 'disabled'}`);
        });
    }
    
    if (lightToggle) {
        const saved = localStorage.getItem('alert-light-enabled');
        lightToggle.checked = saved !== 'false'; // Default true
        
        lightToggle.addEventListener('change', function() {
            localStorage.setItem('alert-light-enabled', this.checked);
            console.log(`☀️ Light alerts: ${this.checked ? 'ON' : 'OFF'}`);
            showToast(`Light alerts ${this.checked ? 'enabled' : 'disabled'}`);
        });
    }
    
    if (moistureToggle || tempToggle || humidityToggle || lightToggle) {
        console.log('✅ Alert Management toggles initialized');
    }
}

// Update alert statistics on alerts page
function updateAlertStatistics() {
    const criticalCount = alertHistory.filter(a => a.type === 'Critical').length;
    const warningCount = alertHistory.filter(a => a.type === 'Warning').length;
    
    const criticalEl = document.getElementById('criticalAlertsCount');
    const warningEl = document.getElementById('warningAlertsCount');
    const resolvedEl = document.getElementById('resolvedAlertsCount');
    
    if (criticalEl) criticalEl.textContent = criticalCount;
    if (warningEl) warningEl.textContent = warningCount;
    if (resolvedEl) resolvedEl.textContent = '0'; // For now
}

// Export to CSV
function exportToCSV() {
    if (historicalData.length === 0) {
        alert('No data available to export. Please wait for data to be collected.');
        return;
    }
    
    console.log('📥 Exporting to CSV...');
    
    // Sensor Data CSV
    let csvContent = "=== SENSOR DATA ===\n";
    csvContent += "Timestamp,Soil Moisture (%),Temperature (°C),Humidity (%),Light Intensity (lux)\n";
    
    historicalData.forEach(entry => {
        csvContent += `${entry.timestamp},${entry.moisture},${entry.temperature},${entry.humidity},${entry.light}\n`;
    });
    
    // Alerts CSV
    if (alertHistory.length > 0) {
        csvContent += "\n=== ALERTS ===\n";
        csvContent += "Timestamp,Sensor,Type,Message,Value\n";
        
        alertHistory.forEach(alert => {
            csvContent += `${alert.timestamp},${alert.sensor},${alert.type},"${alert.message}",${alert.value}\n`;
        });
    }
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `agrisense_data_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    console.log('✅ CSV exported successfully!');
    alert(`CSV file downloaded! \nSensor Data: ${historicalData.length} entries\nAlerts: ${alertHistory.length} entries`);
}

// Export to JSON
function exportToJSON() {
    if (historicalData.length === 0) {
        alert('No data available to export. Please wait for data to be collected.');
        return;
    }
    
    console.log('📥 Exporting to JSON...');
    
    const jsonData = {
        exportDate: new Date().toISOString(),
        channel: THINGSPEAK_CHANNEL_ID,
        sensorDataPoints: historicalData.length,
        alertsCount: alertHistory.length,
        sensorData: historicalData,
        alerts: alertHistory
    };
    
    const jsonContent = JSON.stringify(jsonData, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `agrisense_data_${new Date().toISOString().slice(0, 10)}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    console.log('✅ JSON exported successfully!');
    alert(`JSON file downloaded!\nSensor Data: ${historicalData.length} entries\nAlerts: ${alertHistory.length} entries`);
}

// Generate and download PDF report automatically
function printReport() {
    if (historicalData.length === 0) {
        alert('No data available. Please wait for sensor data to be collected.');
        return;
    }
    
    console.log('📝 Generating PDF report...');
    
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        let yPos = 20;
        
        // Title
        doc.setFontSize(20);
        doc.setTextColor(14, 165, 233);
        doc.text('AgriSense Sensor Report', 105, yPos, { align: 'center' });
        yPos += 8;
        
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text('Complete Sensor Data & Alert Analysis', 105, yPos, { align: 'center' });
        yPos += 15;
        
        // Metadata
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 20, yPos);
        yPos += 5;
        doc.text(`Channel ID: ${THINGSPEAK_CHANNEL_ID}`, 20, yPos);
        yPos += 5;
        doc.text(`Total Data Points: ${historicalData.length} | Total Alerts: ${alertHistory.length}`, 20, yPos);
        yPos += 12;
        
        // ===== DASHBOARD VALUES (Current Readings) =====
        doc.setFontSize(14);
        doc.setTextColor(14, 165, 233);
        doc.text('Latest Sensor Readings', 20, yPos);
        yPos += 8;
        
        const latest = historicalData[historicalData.length - 1];
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        
        // Box for current readings
        doc.setDrawColor(14, 165, 233);
        doc.setLineWidth(0.5);
        doc.rect(20, yPos - 3, 170, 25);
        
        doc.text(`Soil Moisture: ${latest.moisture.toFixed(1)}%`, 25, yPos + 2);
        doc.text(`Temperature: ${latest.temperature.toFixed(1)} C`, 25, yPos + 8);
        doc.text(`Humidity: ${latest.humidity.toFixed(1)}%`, 25, yPos + 14);
        doc.text(`Light: ${latest.light.toFixed(0)} lux`, 25, yPos + 20);
        yPos += 30;
        
        // Trends Analysis
        doc.setFontSize(14);
        doc.setTextColor(14, 165, 233);
        doc.text('Sensor Trends (Last 10 Readings)', 20, yPos);
        yPos += 8;
        
        // Calculate trends from last 10 data points
        const trendData = historicalData.slice(-10);
        
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        
        // Moisture Trend
        const moistureValues = trendData.map(d => d.moisture);
        const moistureAvg = (moistureValues.reduce((a,b) => a+b, 0) / moistureValues.length).toFixed(1);
        const moistureMin = Math.min(...moistureValues).toFixed(1);
        const moistureMax = Math.max(...moistureValues).toFixed(1);
        
        doc.text(`Soil Moisture:  Avg: ${moistureAvg}%  |  Min: ${moistureMin}%  |  Max: ${moistureMax}%`, 20, yPos);
        yPos += 6;
        
        // Temperature Trend
        const tempValues = trendData.map(d => d.temperature);
        const tempAvg = (tempValues.reduce((a,b) => a+b, 0) / tempValues.length).toFixed(1);
        const tempMin = Math.min(...tempValues).toFixed(1);
        const tempMax = Math.max(...tempValues).toFixed(1);
        
        doc.text(`Temperature:    Avg: ${tempAvg}C  |  Min: ${tempMin}C  |  Max: ${tempMax}C`, 20, yPos);
        yPos += 6;
        
        // Humidity Trend
        const humidityValues = trendData.map(d => d.humidity);
        const humidityAvg = (humidityValues.reduce((a,b) => a+b, 0) / humidityValues.length).toFixed(1);
        const humidityMin = Math.min(...humidityValues).toFixed(1);
        const humidityMax = Math.max(...humidityValues).toFixed(1);
        
        doc.text(`Humidity:       Avg: ${humidityAvg}%  |  Min: ${humidityMin}%  |  Max: ${humidityMax}%`, 20, yPos);
        yPos += 6;
        
        // Light Trend
        const lightValues = trendData.map(d => d.light);
        const lightAvg = (lightValues.reduce((a,b) => a+b, 0) / lightValues.length).toFixed(0);
        const lightMin = Math.min(...lightValues).toFixed(0);
        const lightMax = Math.max(...lightValues).toFixed(0);
        
        doc.text(`Light:          Avg: ${lightAvg} lux  |  Min: ${lightMin}  |  Max: ${lightMax}`, 20, yPos);
        yPos += 12;
        
        // Add All Sensors Graph if available
        const graphsAvailable = document.getElementById('allSensorsChart') !== null;
        
        if (graphsAvailable && trendsCharts.allSensors) {
            // Check if we need new page for graph
            if (yPos > 160) {
                doc.addPage();
                yPos = 20;
            }
            
            doc.setFontSize(14);
            doc.setTextColor(14, 165, 233);
            doc.text('All Sensors Data Over Time', 20, yPos);
            yPos += 6;
            
            try {
                const allSensorsCanvas = document.getElementById('allSensorsChart');
                if (allSensorsCanvas) {
                    const imgData = allSensorsCanvas.toDataURL('image/png', 1.0);
                    
                    // Add graph
                    doc.addImage(imgData, 'PNG', 15, yPos, 180, 75);
                    yPos += 80;
                    
                    if (DEBUG_MODE) console.log('✅ Graph added to PDF');
                }
            } catch (e) {
                console.error('❌ Could not add graph:', e);
            }
        }
        
        // Recent Data Table Header
        doc.setFontSize(12);
        doc.setTextColor(14, 165, 233);
        doc.text('Recent Sensor Data', 20, yPos);
        yPos += 8;
        
        doc.setFontSize(8);
        doc.setTextColor(0, 0, 0);
        
        trendData.forEach((entry, index) => {
            if (yPos > 270) {
                doc.addPage();
                yPos = 20;
            }
            
            doc.text(`${index + 1}.`, 20, yPos);
            doc.text(entry.timestamp, 28, yPos);
            doc.text(`M:${entry.moisture.toFixed(1)}%`, 95, yPos);
            doc.text(`T:${entry.temperature.toFixed(1)}C`, 120, yPos);
            doc.text(`H:${entry.humidity.toFixed(1)}%`, 145, yPos);
            doc.text(`L:${entry.light.toFixed(0)}`, 170, yPos);
            yPos += 5;
        });
        
        // ===== ALERT HISTORY =====
        if (alertHistory.length > 0) {
            // Check if we need new page
            if (yPos > 240) {
                doc.addPage();
                yPos = 20;
            }
            
            yPos += 8;
            doc.setFontSize(14);
            doc.setTextColor(220, 38, 38);
            doc.text(`Alerts (${alertHistory.length} total)`, 20, yPos);
            yPos += 8;
            
            doc.setFontSize(8);
            const recentAlerts = alertHistory.slice(-8);
            
            recentAlerts.forEach((alert, index) => {
                if (yPos > 275) {
                    doc.addPage();
                    yPos = 20;
                }
                
                if (alert.type === 'Critical') {
                    doc.setTextColor(220, 38, 38);
                } else {
                    doc.setTextColor(245, 158, 11);
                }
                
                doc.text(`${index + 1}. [${alert.type}] ${alert.sensor}`, 20, yPos);
                yPos += 4;
                doc.setTextColor(0, 0, 0);
                doc.text(`   ${alert.message}`, 20, yPos);
                yPos += 4;
                doc.setTextColor(100, 100, 100);
                doc.text(`   ${alert.timestamp}`, 20, yPos);
                yPos += 6;
            });
        }
        
        // Footer
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text('AgriSense IoT Monitoring System', 105, 285, { align: 'center' });
        
        // Save PDF
        const filename = `AgriSense_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
        doc.save(filename);
        
        console.log(`✅ PDF downloaded: ${filename}`);
        showToast('Report downloaded!');
        
    } catch (error) {
        console.error('❌ PDF generation failed:', error);
        alert('Failed to generate PDF. Please try again.');
    }
}
    
// Add event listeners for print button only
function initializeExportButtons() {
    const printBtn = document.getElementById('printBtn');
    
    if (printBtn) {
        printBtn.addEventListener('click', printReport);
        console.log('✅ Print button initialized');
    }
}
