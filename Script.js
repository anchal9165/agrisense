/* ==================  AgriSense  ================== */
/* ==================  AgriSense  ================== */
// Flag to indicate that Script.js has loaded
window.scriptLoaded = true;

// Test function to verify Script.js is working
window.testScriptFunction = function() {
    console.log('Script.js test function called successfully!');
    return 'Script.js is working correctly!';
};

let moistureChart, tempChart, humidityChart, lightChart, allSensorsChart;
let moistureScale = 'log', tempScale = 'log', humidityScale = 'log', lightScale = 'log', allSensorsScale = 'log';
let startTime = new Date();
const apiKey = "ONZRZ6M3VGS83GQL";
const channelId = "3063153";

// ThingSpeak data fetching configuration
const THINGSPEAK_CONFIG = {
    baseUrl: 'https://api.thingspeak.com',
    maxRetries: 3,
    retryDelay: 2000, // 2 seconds
    timeout: 10000,   // 10 seconds
    updateInterval: 30000 // 30 seconds
};

// Fallback data for offline testing
const FALLBACK_DATA = {
    soilMoisture: 45.5,
    temperature: 24.3,
    humidity: 65.2,
    lightIntensity: 5420.7,
    createdAt: new Date()
};

// Connection status tracking
let connectionStatus = 'unknown'; // 'connected', 'disconnected', 'connecting', 'error'
let consecutiveFailures = 0;
const MAX_CONSECUTIVE_FAILURES = 5;


let pages = {};

// Remove references to non-existent elements that cause JavaScript errors
// const themeToggle = document.getElementById('theme-toggle');  // This element doesn't exist
// const uptimeElement = document.getElementById('uptime');      // This element doesn't exist
// const lastFetch = document.getElementById('lastFetch');       // This element doesn't exist
// Remove references to non-existent elements that cause JavaScript errors
// const themeToggle = document.getElementById('theme-toggle');  // This element doesn't exist
// const uptimeElement = document.getElementById('uptime');      // This element doesn't exist
// const lastFetch = document.getElementById('lastFetch');       // This element doesn't exist
// Global function for debugging mobile menu
function debugMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    const slideNavbar = document.getElementById('slide-navbar');
    const navbarOverlay = document.getElementById('navbar-overlay');
    
    console.log('Mobile menu debug info:', { 
        mobileMenuToggle, 
        slideNavbar, 
        navbarOverlay,
        slideNavbarClass: slideNavbar ? slideNavbar.className : 'N/A',
        navbarOverlayClass: navbarOverlay ? navbarOverlay.className : 'N/A'
    });
    
    // Try to manually trigger the menu
    if (mobileMenuToggle && slideNavbar) {
        console.log('Attempting to manually trigger mobile menu');
        slideNavbar.classList.toggle('open');
        if (navbarOverlay) {
            navbarOverlay.classList.toggle('open');
        }
        document.body.classList.toggle('overflow-hidden');
        console.log('Manual trigger completed. New states:', {
            slideNavbarClass: slideNavbar.className,
            navbarOverlayClass: navbarOverlay ? navbarOverlay.className : 'N/A',
            bodyOverflowHidden: document.body.classList.contains('overflow-hidden')
        });
        return true;
    } else {
        console.log('Could not find mobile menu elements');
        return false;
    }
}

// Manual test function for mobile menu
function testMobileMenu() {
    return debugMobileMenu();
}

// Additional manual toggle function
function toggleMobileMenu() {
    const slideNavbar = document.getElementById('slide-navbar');
    const navbarOverlay = document.getElementById('navbar-overlay');
    
    if (slideNavbar) {
        console.log('Toggling mobile menu manually');
        const isOpen = slideNavbar.classList.contains('open');
        console.log('Menu is currently', isOpen ? 'open' : 'closed');
        
        slideNavbar.classList.toggle('open');
        if (navbarOverlay) {
            navbarOverlay.classList.toggle('open');
        }
        document.body.classList.toggle('overflow-hidden');
        
        console.log('After toggle - Menu is now', slideNavbar.classList.contains('open') ? 'open' : 'closed');
        return true;
    } else {
        console.log('Could not find slide navbar element');
        return false;
    }
}

// Manual function to test ThingSpeak data fetching
async function testThingSpeakData() {
    console.log('Testing ThingSpeak data fetch with API key:', apiKey, 'and channel ID:', channelId);
    const data = await fetchThingSpeakData();
    console.log('Fetched data:', data);
    return data;
}

// Function to display current ThingSpeak API configuration
function showThingSpeakConfig() {
    console.log('ThingSpeak API Configuration:');
    console.log('- API Key:', apiKey);
    console.log('- Channel ID:', channelId);
    console.log('- API Endpoint (last feed):', `https://api.thingspeak.com/channels/${channelId}/feeds/last.json?api_key=${apiKey}`);
    console.log('- API Endpoint (historical):', `https://api.thingspeak.com/channels/${channelId}/feeds.json?api_key=${apiKey}&results=20`);
    
    // Also display this information in an alert for easy access
    alert(`ThingSpeak API Configuration:
API Key: ${apiKey}
Channel ID: ${channelId}
Endpoint (last feed): https://api.thingspeak.com/channels/${channelId}/feeds/last.json?api_key=${apiKey.substring(0, 5)}...
Endpoint (historical): https://api.thingspeak.com/channels/${channelId}/feeds.json?api_key=${apiKey.substring(0, 5)}...&results=20`);
}

// Function to test direct connection to ThingSpeak API
async function testThingSpeakConnection() {
    try {
        console.log('Testing direct connection to ThingSpeak API...');
        
        // Test the channel info endpoint first
        const channelInfoUrl = `https://api.thingspeak.com/channels/${channelId}.json?api_key=${apiKey}`;
        console.log('Testing channel info endpoint:', channelInfoUrl);
        
        const channelResponse = await fetch(channelInfoUrl);
        if (!channelResponse.ok) {
            throw new Error(`Channel info request failed with status ${channelResponse.status}`);
        }
        
        const channelInfo = await channelResponse.json();
        console.log('Channel info response:', channelInfo);
        
        // Test the last feed endpoint
        const lastFeedUrl = `https://api.thingspeak.com/channels/${channelId}/feeds/last.json?api_key=${apiKey}`;
        console.log('Testing last feed endpoint:', lastFeedUrl);
        
        const lastFeedResponse = await fetch(lastFeedUrl);
        if (!lastFeedResponse.ok) {
            throw new Error(`Last feed request failed with status ${lastFeedResponse.status}`);
        }
        
        const lastFeed = await lastFeedResponse.json();
        console.log('Last feed response:', lastFeed);
        
        showSuccessToast('ThingSpeak API connection test successful!');
        console.log('ThingSpeak API connection test completed successfully');
        
        return { channelInfo, lastFeed };
    } catch (error) {
        console.error('ThingSpeak API connection test failed:', error);
        showErrorToast('ThingSpeak API connection test failed: ' + error.message);
        return null;
    }
}

// Utility functions (moved up so they're available before DOMContentLoaded)
const Utils = {
    // Format time in 12-hour format
    formatTime12Hour: (date) => {
        let hours = date.getHours();
        const minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        return hours + ':' + (minutes < 10 ? '0' + minutes : minutes) + ' ' + ampm;
    },
    
    // Format time for display
    formatTime: (date) => {
        return date.toLocaleTimeString();
    },
    
    // Format date for display
    formatDate: (date) => {
        return date.toLocaleString('en-GB');
    },
    
    // Get theme from localStorage or default to light
    getTheme: () => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) return savedTheme;
        
        // Default to light theme
        return 'light';
    },
    
    // Set theme
    setTheme: (theme) => {
        // Always use light theme
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
        updateChartColors();
        // Update body background class
        const body = document.body;
        body.classList.remove('bg-gradient-to-br', 'from-gray-800', 'to-gray-900');
        body.classList.add('bg-gradient-to-br', 'from-blue-50', 'to-green-50');
    },
    
    // Create loading indicator
    createLoadingIndicator: () => {
        const loader = document.createElement('div');
        loader.className = 'loading-indicator';
        loader.innerHTML = `
            <div class="loading-spinner-container">
                <div class="loading-spinner"></div>
                <p>Loading data...</p>
            </div>
        `;
        return loader;
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    console.log('✅ DOMContentLoaded event fired - Script.js is initializing...');
    
    // Initialize DOM elements
    toastContainer = document.getElementById('toastContainer');
    alertHistoryBox = document.getElementById('alertHistoryBox');
    
    // Log initialization status
    console.log('✅ DOM Elements initialized:', {
        toastContainer: !!toastContainer,
        alertHistoryBox: !!alertHistoryBox
    });
    
    // Set initial theme to light
    Utils.setTheme('light');
    
    // Add event listeners for navigation links
    const navLinks = document.querySelectorAll('.nav-link');
    console.log('Found nav links:', navLinks.length); // Debug log
    navLinks.forEach((link, index) => {
        console.log(`Attaching event listener to link ${index}:`, link); // Debug log
        // For multi-page navigation, we don't prevent default behavior
        // The links will navigate normally to the respective pages
    });
    
    // Remove the handleNavClick function since we're not using SPA navigation
    
    // Global event handlers for mobile menu
    const handleMobileMenuToggle = function(e) {
        const slideNavbar = document.getElementById('slide-navbar');
        const navbarOverlay = document.getElementById('navbar-overlay');
        
        console.log('Hamburger menu clicked');
        console.log('Slide navbar before toggle:', slideNavbar ? slideNavbar.className : 'N/A');
        if (navbarOverlay) {
            console.log('Navbar overlay before toggle:', navbarOverlay.className);
        }
        e.stopPropagation();
        if (slideNavbar) {
            slideNavbar.classList.toggle('open');
        }
        if (navbarOverlay) {
            navbarOverlay.classList.toggle('open');
        }
        document.body.classList.toggle('overflow-hidden');
        console.log('Slide navbar after toggle:', slideNavbar ? slideNavbar.className : 'N/A');
        if (navbarOverlay) {
            console.log('Navbar overlay after toggle:', navbarOverlay.className);
        }
        console.log('Body overflow-hidden class:', document.body.classList.contains('overflow-hidden'));
    };
    
    const handleOverlayClick = function() {
        const slideNavbar = document.getElementById('slide-navbar');
        const navbarOverlay = document.getElementById('navbar-overlay');
        
        console.log('Overlay clicked');
        console.log('Slide navbar before close:', slideNavbar ? slideNavbar.className : 'N/A');
        console.log('Navbar overlay before close:', navbarOverlay ? navbarOverlay.className : 'N/A');
        if (slideNavbar) {
            slideNavbar.classList.remove('open');
        }
        if (navbarOverlay) {
            navbarOverlay.classList.remove('open');
        }
        document.body.classList.remove('overflow-hidden');
        console.log('Slide navbar after close:', slideNavbar ? slideNavbar.className : 'N/A');
        console.log('Navbar overlay after close:', navbarOverlay ? navbarOverlay.className : 'N/A');
        console.log('Body overflow-hidden class after close:', document.body.classList.contains('overflow-hidden'));
    };
    
    const handleEscapeKey = function(e) {
        const slideNavbar = document.getElementById('slide-navbar');
        const navbarOverlay = document.getElementById('navbar-overlay');
        
        if (e.key === 'Escape' && slideNavbar && slideNavbar.classList.contains('open')) {
            console.log('Escape key pressed');
            slideNavbar.classList.remove('open');
            if (navbarOverlay) {
                navbarOverlay.classList.remove('open');
            }
            document.body.classList.remove('overflow-hidden');
        }
    };
    
    const handleWindowResize = function() {
        const slideNavbar = document.getElementById('slide-navbar');
        const navbarOverlay = document.getElementById('navbar-overlay');
        
        if (window.innerWidth >= 768 && slideNavbar) {
            console.log('Resized to desktop view');
            console.log('Slide navbar before resize close:', slideNavbar.className);
            if (navbarOverlay) {
                console.log('Navbar overlay before resize close:', navbarOverlay.className);
            }
            slideNavbar.classList.remove('open');
            if (navbarOverlay) {
                navbarOverlay.classList.remove('open');
            }
            document.body.classList.remove('overflow-hidden');
            console.log('Slide navbar after resize close:', slideNavbar.className);
            if (navbarOverlay) {
                console.log('Navbar overlay after resize close:', navbarOverlay.className);
            }
            console.log('Body overflow-hidden class after resize close:', document.body.classList.contains('overflow-hidden'));
        }
    };
    
    // Robust mobile menu functionality
    function initializeMobileMenu() {
        const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
        const slideNavbar = document.getElementById('slide-navbar');
        const navbarOverlay = document.getElementById('navbar-overlay');
        
        console.log('Initializing mobile menu. Elements found:', { 
            mobileMenuToggle: !!mobileMenuToggle, 
            slideNavbar: !!slideNavbar, 
            navbarOverlay: !!navbarOverlay 
        });
        
        // Remove any existing event listeners to prevent duplicates
        if (mobileMenuToggle) {
            mobileMenuToggle.removeEventListener('click', handleMobileMenuToggle);
        }
        if (navbarOverlay) {
            navbarOverlay.removeEventListener('click', handleOverlayClick);
        }
        document.removeEventListener('keydown', handleEscapeKey);
        window.removeEventListener('resize', handleWindowResize);
        
        if (mobileMenuToggle && slideNavbar) {
            // Add click event listener for hamburger menu
            mobileMenuToggle.addEventListener('click', handleMobileMenuToggle);
            console.log('Added click event listener to mobile menu toggle');
            
            // Also try attaching the event listener using onclick as a fallback
            mobileMenuToggle.onclick = handleMobileMenuToggle;
            console.log('Also attached onclick handler as fallback');
        } else {
            console.log('Failed to add mobile menu event listener. Elements found:', {
                mobileMenuToggle: !!mobileMenuToggle,
                slideNavbar: !!slideNavbar
            });
            
            // Try to find the mobile menu toggle button by other means
            const fallbackMenuToggle = document.querySelector('#mobile-menu-toggle');
            if (fallbackMenuToggle && slideNavbar) {
                console.log('Found mobile menu toggle with querySelector');
                fallbackMenuToggle.addEventListener('click', handleMobileMenuToggle);
                console.log('Added click event listener to fallback mobile menu toggle');
            } else {
                console.log('Could not find mobile menu toggle even with querySelector');
            }
        }
        
        // Close menu when clicking overlay
        if (navbarOverlay) {
            navbarOverlay.addEventListener('click', handleOverlayClick);
        }
        
        // Close menu when pressing Escape key
        document.addEventListener('keydown', handleEscapeKey);
        
        // Close menu when resizing to desktop
        window.addEventListener('resize', handleWindowResize);
    }
    
    // Initialize mobile menu only once
    initializeMobileMenu();
    
    // Add a fallback in case the initial initialization failed
    // Try again after a short delay to ensure DOM is fully loaded
    setTimeout(initializeMobileMenu, 100);
    
    // Add another fallback for mobile menu initialization
    setTimeout(() => {
        console.log('Running additional mobile menu initialization check');
        const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
        const slideNavbar = document.getElementById('slide-navbar');
        
        if (mobileMenuToggle && slideNavbar && !mobileMenuToggle.hasAttribute('data-mobile-menu-initialized')) {
            console.log('Adding additional event listener to mobile menu toggle');
            mobileMenuToggle.addEventListener('click', handleMobileMenuToggle);
            mobileMenuToggle.setAttribute('data-mobile-menu-initialized', 'true');
        }
    }, 500);
    
    // Theme toggle (with error handling)
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            // Always set to light theme
            Utils.setTheme('light');
            const themeIcon = themeToggle.querySelector('i');
            const themeText = themeToggle.querySelector('span');
            if (themeIcon) {
                themeIcon.setAttribute('data-lucide', 'sun');
            }
            if (themeText) {
                themeText.textContent = 'Light Mode';
            }
            if (typeof lucide !== 'undefined') lucide.createIcons();
            showSuccessToast('Switched to light mode');
        });
    } else {
        console.log('Theme toggle element not found');
    }
    
    // Settings page theme buttons
    document.getElementById('light-theme-btn')?.addEventListener('click', () => {
        Utils.setTheme('light');
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            const themeIcon = themeToggle.querySelector('i');
            const themeText = themeToggle.querySelector('span');
            if (themeIcon) themeIcon.setAttribute('data-lucide', 'sun');
            if (themeText) themeText.textContent = 'Light Mode';
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        showSuccessToast('Switched to light mode');
    });

    document.getElementById('dark-theme-btn')?.addEventListener('click', () => {
        // Even when clicking dark theme, we'll keep light theme
        Utils.setTheme('light');
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            const themeIcon = themeToggle.querySelector('i');
            const themeText = themeToggle.querySelector('span');
            if (themeIcon) themeIcon.setAttribute('data-lucide', 'sun');
            if (themeText) themeText.textContent = 'Light Mode';
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        showSuccessToast('Switched to light mode');
    });

    // Font size adjustment
    let fontSizeMultiplier = 1;
    document.getElementById('increase-font')?.addEventListener('click', () => {
        fontSizeMultiplier = Math.min(1.5, fontSizeMultiplier + 0.1);
        document.body.style.fontSize = `${fontSizeMultiplier}rem`;
        const fontSizeValue = document.getElementById('font-size-value');
        if (fontSizeValue) fontSizeValue.textContent = `${Math.round(fontSizeMultiplier * 100)}%`;
    });

    document.getElementById('decrease-font')?.addEventListener('click', () => {
        fontSizeMultiplier = Math.max(0.8, fontSizeMultiplier - 0.1);
        document.body.style.fontSize = `${fontSizeMultiplier}rem`;
        const fontSizeValue = document.getElementById('font-size-value');
        if (fontSizeValue) fontSizeValue.textContent = `${Math.round(fontSizeMultiplier * 100)}%`;
    });
    
    // Add event listeners for chart scale toggle buttons
    document.getElementById('toggleMoistureScale')?.addEventListener('click', toggleMoistureScale);
    document.getElementById('toggleTempScale')?.addEventListener('click', toggleTempScale);
    document.getElementById('toggleHumidityScale')?.addEventListener('click', toggleHumidityScale);
    document.getElementById('toggleLightScale')?.addEventListener('click', toggleLightScale);
    document.getElementById('toggleAllSensorsScale')?.addEventListener('click', toggleAllSensorsScale);
    
    // Add event listeners for export buttons
    document.getElementById('exportCsvBtn')?.addEventListener('click', exportToCSV);
    document.getElementById('exportJsonBtn')?.addEventListener('click', exportToJSON);
    document.getElementById('exportPdfBtn')?.addEventListener('click', exportToPDF);
    document.getElementById('printBtn')?.addEventListener('click', printReport);
    
    // Add event listeners for alert management buttons
    document.getElementById('manageAlertsBtn')?.addEventListener('click', manageAlerts);
    document.getElementById('clearResolvedBtn')?.addEventListener('click', clearResolvedAlerts);
    
    // Add filter functionality
    document.getElementById('filterAlerts')?.addEventListener('change', function() {
        const filterValue = this.value;
        // This would filter the alerts based on the selected sensor
        // Implementation would depend on how alerts are stored and displayed
        showSuccessToast(`Filtering alerts by: ${filterValue}`);
    });

    // Add this function to manage alerts
    function manageAlerts() {
        // This function would be called to show the alert management interface
        // For now, we'll just show a toast message
        showSuccessToast('Alert management feature is being developed');
    }

    // Initial data fetch
    updateSensorReadings().then(() => {
        console.log('Initial sensor data fetch completed');
    }).catch(error => {
        console.error('Error in initial sensor data fetch:', error);
    });
    updateUptime();
    
    // Fetch historical data for charts
    fetchHistoricalData().then(historicalData => {
        if (historicalData.length > 0) {
            // Process historical data and update charts
            historicalData.forEach(feed => {
                const data = {
                    soilMoisture: +(feed.field1 || 0),
                    temperature: +(feed.field2 || 0),
                    humidity: +(feed.field3 || 0),
                    lightIntensity: +(feed.field4 || 0),
                    createdAt: new Date(feed.created_at)
                };
                updateCharts(data, data.createdAt);
            });
        }
    }).catch(error => {
        console.error('Error fetching historical data:', error);
    });
    
    // Clean old alerts on startup
    cleanOldAlerts();
    
    // Set up intervals using the configured update interval
    setInterval(updateSensorReadings, THINGSPEAK_CONFIG.updateInterval);
    setInterval(updateUptime, 1000);
    // Clean old alerts weekly
    setInterval(cleanOldAlerts, 24 * 60 * 60 * 1000); // Check daily
    
    // Add event listener for clear alerts button
    document.getElementById('clearAlertsBtn')?.addEventListener('click', clearAllAlerts);
});

// DOM Elements - will be initialized after DOM loads
let toastContainer = null;
let alertHistoryBox = null;

// Loading indicators
const loadingIndicators = {
    dashboard: null,
    trends: null
};

/* Utility functions are defined earlier to ensure they are available before usage. */

/* ----------- Page Switcher ----------- */
// Removed SPA navigation functions since we're using multi-page navigation

/* ----------- Chart Configuration ----------- */
const ChartConfig = {
    // Base configuration for all charts
    baseConfig: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
            duration: 700,
            easing: 'easeInOutQuart'
        },
        plugins: {
            legend: {
                display: true,
                labels: {
                    color: '#333333'
                }
            },
            tooltip: {
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                titleColor: '#333333',
                bodyColor: '#333333',
                borderColor: 'rgba(0, 0, 0, 0.1)',
                borderWidth: 1,
                cornerRadius: 8,
                displayColors: true,
                padding: 12,
                callbacks: {
                    title: function(tooltipItems) {
                        return tooltipItems[0].label;
                    }
                }
            },
            filler: {
                propagate: false
            }
        },
        interaction: {
            mode: 'index',
            intersect: false
        }
    },
    
    // Get chart colors based on current theme (always light)
    getColors: () => {
        return {
            gridColor: 'rgba(0, 0, 0, 0.05)',
            textColor: '#333333',
            backgroundColor: 'rgba(255, 255, 255, 0.8)'
        };
    },
    
    // Chart configurations for each sensor type
    moisture: {
        borderColor: '#3b82f6',
        backgroundColor: (context) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(59, 130, 246, 0.3)');
            gradient.addColorStop(1, 'rgba(59, 130, 246, 0.05)');
            return gradient;
        },
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: '#ffffff'
    },
    
    temperature: {
        borderColor: '#ef4444',
        backgroundColor: (context) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(239, 68, 68, 0.3)');
            gradient.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
            return gradient;
        },
        pointBackgroundColor: '#ef4444',
        pointBorderColor: '#ffffff'
    },
    
    humidity: {
        borderColor: '#10b981',
        backgroundColor: (context) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
            gradient.addColorStop(1, 'rgba(16, 185, 129, 0.05)');
            return gradient;
        },
        pointBackgroundColor: '#10b981',
        pointBorderColor: '#ffffff'
    },
    
    light: {
        borderColor: '#f59e0b',
        backgroundColor: (context) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(245, 158, 11, 0.3)');
            gradient.addColorStop(1, 'rgba(245, 158, 11, 0.05)');
            return gradient;
        },
        pointBackgroundColor: '#f59e0b',
        pointBorderColor: '#ffffff'
    },
    
    // Configuration for all sensors chart
    allSensors: {
        moisture: {
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            pointBackgroundColor: '#3b82f6',
            pointBorderColor: '#ffffff'
        },
        temperature: {
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            pointBackgroundColor: '#ef4444',
            pointBorderColor: '#ffffff'
        },
        humidity: {
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            pointBackgroundColor: '#10b981',
            pointBorderColor: '#ffffff'
        },
        light: {
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.1)',
            pointBackgroundColor: '#f59e0b',
            pointBorderColor: '#ffffff'
        }
    }
};

/* ----------- Chart Initialization Functions ----------- */
function initializeMoistureChart() {
    const ctx = document.getElementById('moistureChart');
    if (!ctx) return;
    
    const chartCtx = ctx.getContext('2d');
    const colors = ChartConfig.getColors();
    const chartColors = ChartConfig.moisture;
    
    moistureChart = new Chart(chartCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Soil Moisture (%)',
                data: [],
                borderColor: chartColors.borderColor,
                backgroundColor: chartColors.backgroundColor,
                tension: 0.4,
                fill: true,
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: chartColors.pointBackgroundColor,
                pointBorderColor: chartColors.pointBorderColor,
                pointBorderWidth: 2,
                pointHoverRadius: 7,
                pointHoverBorderWidth: 3
            }]
        },
        options: {
            ...ChartConfig.baseConfig,
            scales: {
                x: {
                    grid: {
                        display: false,
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: 8
                    }
                },
                y: {
                    type: moistureScale === 'log' ? 'logarithmic' : 'linear',
                    grid: {
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        callback: function(value) {
                            return Number(value.toString());
                        }
                    },
                    title: {
                        display: true,
                        text: 'Percentage (%)',
                        color: colors.textColor
                    }
                }
            },
            plugins: {
                ...ChartConfig.baseConfig.plugins,
                tooltip: {
                    ...ChartConfig.baseConfig.plugins.tooltip,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(2)} %`;
                        }
                    }
                },
                title: {
                    display: true,
                    text: 'Soil Moisture Over Time',
                    color: colors.textColor,
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    padding: {
                        top: 10,
                        bottom: 20
                    }
                }
            }
        }
    });
}

function initializeTempChart() {
    const ctx = document.getElementById('tempChart');
    if (!ctx) return;
    
    const chartCtx = ctx.getContext('2d');
    const colors = ChartConfig.getColors();
    const chartColors = ChartConfig.temperature;
    
    tempChart = new Chart(chartCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Temperature (°C)',
                data: [],
                borderColor: chartColors.borderColor,
                backgroundColor: chartColors.backgroundColor,
                tension: 0.4,
                fill: true,
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: chartColors.pointBackgroundColor,
                pointBorderColor: chartColors.pointBorderColor,
                pointBorderWidth: 2,
                pointHoverRadius: 7,
                pointHoverBorderWidth: 3
            }]
        },
        options: {
            ...ChartConfig.baseConfig,
            scales: {
                x: {
                    grid: {
                        display: false,
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: 8
                    }
                },
                y: {
                    type: tempScale === 'log' ? 'logarithmic' : 'linear',
                    grid: {
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        callback: function(value) {
                            return Number(value.toString());
                        }
                    },
                    title: {
                        display: true,
                        text: 'Temperature (°C)',
                        color: colors.textColor
                    }
                }
            },
            plugins: {
                ...ChartConfig.baseConfig.plugins,
                tooltip: {
                    ...ChartConfig.baseConfig.plugins.tooltip,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(2)} °C`;
                        }
                    }
                },
                title: {
                    display: true,
                    text: 'Temperature Over Time',
                    color: colors.textColor,
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    padding: {
                        top: 10,
                        bottom: 20
                    }
                }
            }
        }
    });
}

function initializeHumidityChart() {
    const ctx = document.getElementById('humidityChart');
    if (!ctx) return;
    
    const chartCtx = ctx.getContext('2d');
    const colors = ChartConfig.getColors();
    const chartColors = ChartConfig.humidity;
    
    humidityChart = new Chart(chartCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Humidity (%)',
                data: [],
                borderColor: chartColors.borderColor,
                backgroundColor: chartColors.backgroundColor,
                tension: 0.4,
                fill: true,
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: chartColors.pointBackgroundColor,
                pointBorderColor: chartColors.pointBorderColor,
                pointBorderWidth: 2,
                pointHoverRadius: 7,
                pointHoverBorderWidth: 3
            }]
        },
        options: {
            ...ChartConfig.baseConfig,
            scales: {
                x: {
                    grid: {
                        display: false,
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: 8
                    }
                },
                y: {
                    type: humidityScale === 'log' ? 'logarithmic' : 'linear',
                    grid: {
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        callback: function(value) {
                            return Number(value.toString());
                        }
                    },
                    title: {
                        display: true,
                        text: 'Humidity (%)',
                        color: colors.textColor
                    }
                }
            },
            plugins: {
                ...ChartConfig.baseConfig.plugins,
                tooltip: {
                    ...ChartConfig.baseConfig.plugins.tooltip,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(2)} %`;
                        }
                    }
                },
                title: {
                    display: true,
                    text: 'Humidity Over Time',
                    color: colors.textColor,
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    padding: {
                        top: 10,
                        bottom: 20
                    }
                }
            }
        }
    });
}

function initializeLightChart() {
    const ctx = document.getElementById('lightChart');
    if (!ctx) return;
    
    const chartCtx = ctx.getContext('2d');
    const colors = ChartConfig.getColors();
    const chartColors = ChartConfig.light;
    
    lightChart = new Chart(chartCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Light Intensity (lux)',
                data: [],
                borderColor: chartColors.borderColor,
                backgroundColor: chartColors.backgroundColor,
                tension: 0.4,
                fill: true,
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: chartColors.pointBackgroundColor,
                pointBorderColor: chartColors.pointBorderColor,
                pointBorderWidth: 2,
                pointHoverRadius: 7,
                pointHoverBorderWidth: 3
            }]
        },
        options: {
            ...ChartConfig.baseConfig,
            scales: {
                x: {
                    grid: {
                        display: false,
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: 8
                    }
                },
                y: {
                    type: lightScale === 'log' ? 'logarithmic' : 'linear',
                    grid: {
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        callback: function(value) {
                            return Number(value.toString());
                        }
                    },
                    title: {
                        display: true,
                        text: 'Light Intensity (lux)',
                        color: colors.textColor
                    }
                }
            },
            plugins: {
                ...ChartConfig.baseConfig.plugins,
                tooltip: {
                    ...ChartConfig.baseConfig.plugins.tooltip,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(2)} lux`;
                        }
                    }
                },
                title: {
                    display: true,
                    text: 'Light Intensity Over Time',
                    color: colors.textColor,
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    padding: {
                        top: 10,
                        bottom: 20
                    }
                }
            }
        }
    });
}

function initializeAllSensorsChart() {
    const ctx = document.getElementById('allSensorsChart');
    if (!ctx) return;
    
    const chartCtx = ctx.getContext('2d');
    const colors = ChartConfig.getColors();
    const sensorColors = ChartConfig.allSensors;
    
    allSensorsChart = new Chart(chartCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Soil Moisture (%)',
                    data: [],
                    borderColor: sensorColors.moisture.borderColor,
                    backgroundColor: sensorColors.moisture.backgroundColor,
                    tension: 0.4,
                    fill: false,
                    borderWidth: 3,
                    pointRadius: 3,
                    pointBackgroundColor: sensorColors.moisture.pointBackgroundColor,
                    pointBorderColor: sensorColors.moisture.pointBorderColor,
                    pointBorderWidth: 2,
                    pointHoverRadius: 5,
                    pointHoverBorderWidth: 3,
                    yAxisID: 'y'
                },
                {
                    label: 'Temperature (°C)',
                    data: [],
                    borderColor: sensorColors.temperature.borderColor,
                    backgroundColor: sensorColors.temperature.backgroundColor,
                    tension: 0.4,
                    fill: false,
                    borderWidth: 3,
                    pointRadius: 3,
                    pointBackgroundColor: sensorColors.temperature.pointBackgroundColor,
                    pointBorderColor: sensorColors.temperature.pointBorderColor,
                    pointBorderWidth: 2,
                    pointHoverRadius: 5,
                    pointHoverBorderWidth: 3,
                    yAxisID: 'y1'
                },
                {
                    label: 'Humidity (%)',
                    data: [],
                    borderColor: sensorColors.humidity.borderColor,
                    backgroundColor: sensorColors.humidity.backgroundColor,
                    tension: 0.4,
                    fill: false,
                    borderWidth: 3,
                    pointRadius: 3,
                    pointBackgroundColor: sensorColors.humidity.pointBackgroundColor,
                    pointBorderColor: sensorColors.humidity.pointBorderColor,
                    pointBorderWidth: 2,
                    pointHoverRadius: 5,
                    pointHoverBorderWidth: 3,
                    yAxisID: 'y2'
                },
                {
                    label: 'Light Intensity (lux)',
                    data: [],
                    borderColor: sensorColors.light.borderColor,
                    backgroundColor: sensorColors.light.backgroundColor,
                    tension: 0.4,
                    fill: false,
                    borderWidth: 3,
                    pointRadius: 3,
                    pointBackgroundColor: sensorColors.light.pointBackgroundColor,
                    pointBorderColor: sensorColors.light.pointBorderColor,
                    pointBorderWidth: 2,
                    pointHoverRadius: 5,
                    pointHoverBorderWidth: 3,
                    yAxisID: 'y3'
                }
            ]
        },
        options: {
            ...ChartConfig.baseConfig,
            scales: {
                x: {
                    grid: {
                        display: false,
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: 8
                    }
                },
                y: {
                    type: allSensorsScale === 'log' ? 'logarithmic' : 'linear',
                    position: 'left',
                    grid: {
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        callback: function(value) {
                            return Number(value.toString());
                        }
                    },
                    title: {
                        display: true,
                        text: 'Soil Moisture (%)',
                        color: colors.textColor
                    }
                },
                y1: {
                    type: allSensorsScale === 'log' ? 'logarithmic' : 'linear',
                    position: 'right',
                    grid: {
                        drawOnChartArea: false,
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        callback: function(value) {
                            return Number(value.toString());
                        }
                    },
                    title: {
                        display: true,
                        text: 'Temperature (°C)',
                        color: colors.textColor
                    }
                },
                y2: {
                    type: allSensorsScale === 'log' ? 'logarithmic' : 'linear',
                    position: 'right',
                    grid: {
                        drawOnChartArea: false,
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        callback: function(value) {
                            return Number(value.toString());
                        }
                    },
                    title: {
                        display: true,
                        text: 'Humidity (%)',
                        color: colors.textColor
                    }
                },
                y3: {
                    type: allSensorsScale === 'log' ? 'logarithmic' : 'linear',
                    position: 'right',
                    grid: {
                        drawOnChartArea: false,
                        color: colors.gridColor
                    },
                    ticks: {
                        color: colors.textColor,
                        callback: function(value) {
                            return Number(value.toString());
                        }
                    },
                    title: {
                        display: true,
                        text: 'Light Intensity (lux)',
                        color: colors.textColor
                    }
                }
            },
            plugins: {
                ...ChartConfig.baseConfig.plugins,
                title: {
                    display: true,
                    text: 'All Sensors Data Over Time',
                    color: colors.textColor,
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    padding: {
                        top: 10,
                        bottom: 20
                    }
                }
            }
        }
    });
}

/* ----------- Charts Initialization for Trends Page ----------- */
function initializeCharts() {
    initializeMoistureChart();
    initializeTempChart();
    initializeHumidityChart();
    initializeLightChart();
    initializeAllSensorsChart(); // Add this line
    
    // Add event listeners for scale toggle buttons
    document.getElementById('toggleMoistureScale')?.addEventListener('click', toggleMoistureScale);
    document.getElementById('toggleTempScale')?.addEventListener('click', toggleTempScale);
    document.getElementById('toggleHumidityScale')?.addEventListener('click', toggleHumidityScale);
    document.getElementById('toggleLightScale')?.addEventListener('click', toggleLightScale);
    document.getElementById('toggleAllSensorsScale')?.addEventListener('click', toggleAllSensorsScale); // Add this line
}

/* ----------- Scale Toggle Functions ----------- */
function toggleMoistureScale() {
    moistureScale = moistureScale === 'log' ? 'linear' : 'log';
    document.querySelector('#trendsPage .bg-gray-100')?.querySelector('span')?.textContent = 
        moistureScale === 'log' ? 'Logarithmic' : 'Linear';
    if (moistureChart) moistureChart.destroy();
    initializeMoistureChart();
    // Re-populate with existing data
    if (window.currentData) {
        updateCharts(window.currentData, window.currentDataTime);
    }
    showSuccessToast(`Moisture chart scale changed to ${moistureScale === 'log' ? 'logarithmic' : 'linear'}`);
}

function toggleTempScale() {
    tempScale = tempScale === 'log' ? 'linear' : 'log';
    document.getElementById('tempScaleBadge').textContent = 
        tempScale === 'log' ? 'Logarithmic' : 'Linear';
    if (tempChart) tempChart.destroy();
    initializeTempChart();
    // Re-populate with existing data
    if (window.currentData) {
        updateCharts(window.currentData, window.currentDataTime);
    }
    showSuccessToast(`Temperature chart scale changed to ${tempScale === 'log' ? 'logarithmic' : 'linear'}`);
}

function toggleHumidityScale() {
    humidityScale = humidityScale === 'log' ? 'linear' : 'log';
    document.getElementById('humidityScaleBadge').textContent = 
        humidityScale === 'log' ? 'Logarithmic' : 'Linear';
    if (humidityChart) humidityChart.destroy();
    initializeHumidityChart();
    // Re-populate with existing data
    if (window.currentData) {
        updateCharts(window.currentData, window.currentDataTime);
    }
    showSuccessToast(`Humidity chart scale changed to ${humidityScale === 'log' ? 'logarithmic' : 'linear'}`);
}

function toggleLightScale() {
    lightScale = lightScale === 'log' ? 'linear' : 'log';
    document.getElementById('lightScaleBadge').textContent = 
        lightScale === 'log' ? 'Logarithmic' : 'Linear';
    if (lightChart) lightChart.destroy();
    initializeLightChart();
    // Re-populate with existing data
    if (window.currentData) {
        updateCharts(window.currentData, window.currentDataTime);
    }
    showSuccessToast(`Light chart scale changed to ${lightScale === 'log' ? 'logarithmic' : 'linear'}`);
}

function toggleAllSensorsScale() {
    allSensorsScale = allSensorsScale === 'log' ? 'linear' : 'log';
    document.getElementById('allSensorsScaleBadge').textContent = 
        allSensorsScale === 'log' ? 'Logarithmic' : 'Linear';
    if (allSensorsChart) allSensorsChart.destroy();
    initializeAllSensorsChart();
    // Re-populate with existing data
    if (window.currentData) {
        updateCharts(window.currentData, window.currentDataTime);
    }
    showSuccessToast(`All sensors chart scale changed to ${allSensorsScale === 'log' ? 'logarithmic' : 'linear'}`);
}

/* ----------- ThingSpeak Fetch ----------- */
async function fetchThingSpeakData(retryCount = 0) {
    console.log(`🔄 fetchThingSpeakData called (attempt ${retryCount + 1})`);
    try {
        console.log(`Fetching data from ThingSpeak API... (Attempt ${retryCount + 1}/${THINGSPEAK_CONFIG.maxRetries + 1})`);
        
        // Update connection status
        updateConnectionStatus('connecting');
        
        // Show loading state
        showLoadingState(true, 'dashboard');
        
        // Add a timeout to prevent hanging requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), THINGSPEAK_CONFIG.timeout);
        
        const url = `${THINGSPEAK_CONFIG.baseUrl}/channels/${channelId}/feeds/last.json?api_key=${apiKey}`;
        console.log('Fetching URL:', url);
        
        const response = await fetch(url, { signal: controller.signal });
        
        clearTimeout(timeoutId);
        
        console.log('Response status:', response.status);
        console.log('Response headers:', [...response.headers.entries()]);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Raw data from ThingSpeak:', data);
        
        // Log the actual field values
        console.log('Field values:', {
            field1: data.field1,
            field2: data.field2,
            field3: data.field3,
            field4: data.field4
        });
        
        // Hide loading state
        showLoadingState(false, 'dashboard');
        
        // Validate that we received data
        if (!data) {
            throw new Error('No data received from ThingSpeak API');
        }
        
        // Check if this is an error response
        if (data.status === 'error' || data.error) {
            throw new Error(data.error || 'ThingSpeak API error');
        }
        
        // Check if we received actual sensor data
        if (data.field1 === undefined && data.field2 === undefined && 
            data.field3 === undefined && data.field4 === undefined) {
            throw new Error('No sensor data fields found in response');
        }
        
        const processedData = {
            soilMoisture: +(data.field1 || 0),
            temperature: +(data.field2 || 0),
            humidity: +(data.field3 || 0),
            lightIntensity: +(data.field4 || 0),
            createdAt: new Date(data.created_at || new Date())
        };
        
        console.log('Processed data:', processedData);
        
        // Reset consecutive failures counter
        consecutiveFailures = 0;
        
        // Update connection status
        updateConnectionStatus('connected');
        
        return processedData;
    } catch (error) {
        console.error('Error fetching data from ThingSpeak:', error);
        
        // Hide loading state
        showLoadingState(false, 'dashboard');
        
        // Increment consecutive failures counter
        consecutiveFailures++;
        
        // Update connection status
        updateConnectionStatus('error');
        
        // If we've reached max retries, try fallback data
        if (retryCount >= THINGSPEAK_CONFIG.maxRetries) {
            console.log('Max retries reached. Trying fallback data.');
            
            // Show appropriate error message
            if (error.name === 'AbortError') {
                showErrorToast('Request timeout. Using simulated data.');
            } else {
                showErrorToast('Failed to fetch sensor data. Using simulated data.');
            }
            
            // Return fallback data for offline testing
            return {
                ...FALLBACK_DATA,
                createdAt: new Date()
            };
        }
        
        // Wait before retrying
        console.log(`Retrying in ${THINGSPEAK_CONFIG.retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, THINGSPEAK_CONFIG.retryDelay));
        
        // Retry
        return fetchThingSpeakData(retryCount + 1);
    }
}

// Function to fetch historical data for charts
async function fetchHistoricalData(retryCount = 0) {
    try {
        console.log(`Fetching historical data from ThingSpeak API... (Attempt ${retryCount + 1}/${THINGSPEAK_CONFIG.maxRetries + 1})`);
        
        // Add a timeout to prevent hanging requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), THINGSPEAK_CONFIG.timeout);
        
        const url = `${THINGSPEAK_CONFIG.baseUrl}/channels/${channelId}/feeds.json?api_key=${apiKey}&results=20`;
        const response = await fetch(url, { signal: controller.signal });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Validate that we received data
        if (!data || !data.feeds || !Array.isArray(data.feeds)) {
            throw new Error('Invalid historical data received from ThingSpeak API');
        }
        
        return data.feeds;
    } catch (error) {
        console.error('Error fetching historical data from ThingSpeak:', error);
        
        // If we've reached max retries, return empty array
        if (retryCount >= THINGSPEAK_CONFIG.maxRetries) {
            // Show appropriate error message
            if (error.name === 'AbortError') {
                showErrorToast('Historical data request timeout.');
            } else {
                showErrorToast('Failed to fetch historical data.');
            }
            
            return [];
        }
        
        // Wait before retrying
        console.log(`Retrying historical data fetch in ${THINGSPEAK_CONFIG.retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, THINGSPEAK_CONFIG.retryDelay));
        
        // Retry
        return fetchHistoricalData(retryCount + 1);
    }
}

/* ----------- Manual Update ----------- */
// Function to check if DOM elements are accessible
function checkDomElements() {
    const elements = {
        'soilMoistureValue': document.getElementById('soilMoistureValue'),
        'temperatureValue': document.getElementById('temperatureValue'),
        'humidityValue': document.getElementById('humidityValue'),
        'lightValue': document.getElementById('lightValue'),
        'lastUpdate': document.getElementById('lastUpdate'),
        'connectionStatus': document.getElementById('connectionStatus')
    };
    
    console.log('DOM Elements Check:');
    Object.keys(elements).forEach(key => {
        console.log(`${key}:`, elements[key] ? 'Found' : 'Not Found');
        if (elements[key]) {
            console.log(`  Current text content:`, elements[key].textContent);
        }
    });
    
    return elements;
}

// Manual function to trigger sensor readings update
async function manualSensorUpdate() {
    console.log('Manually triggering sensor readings update');
    await updateSensorReadings();
    console.log('Sensor readings update completed');
    // Check DOM elements after update
    setTimeout(checkDomElements, 1000);
}

// Make the function globally available
window.manualSensorUpdate = manualSensorUpdate;

// Utility functions (moved up so they're available before DOMContentLoaded)

/* ----------- Error Handling ----------- */
function showErrorToast(message) {
    // Safety check - ensure toastContainer exists
    if (!toastContainer) {
        console.error('Toast container not found. Message:', message);
        toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            console.error('Failed to show toast:', message);
            return;
        }
    }
    
    const id = 'errorToast' + Date.now();
    const html = `
        <div id="${id}" class="flex items-center p-4 mb-4 text-white rounded-lg shadow bg-red-500 animate-fade-in-up">
            <i data-lucide="alert-triangle" class="w-5 h-5 mr-2"></i>
            <div class="text-sm font-medium">${message}</div>
            <button type="button" class="ml-auto -mx-1.5 -my-1.5 rounded-lg focus:ring-2 focus:ring-white p-1.5 hover:bg-white/20 inline-flex h-6 w-6" onclick="this.parentElement.remove()">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', html);
    if (typeof lucide !== 'undefined') lucide.createIcons();
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        const toastEl = document.getElementById(id);
        if (toastEl) toastEl.remove();
    }, 5000);
}

function showSuccessToast(message) {
    // Safety check - ensure toastContainer exists
    if (!toastContainer) {
        console.log('Toast container not found. Message:', message);
        toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            console.log('Failed to show toast:', message);
            return;
        }
    }
    
    const id = 'successToast' + Date.now();
    const html = `
        <div id="${id}" class="flex items-center p-4 mb-4 text-white rounded-lg shadow bg-green-500 animate-fade-in-up">
            <i data-lucide="check-circle" class="w-5 h-5 mr-2"></i>
            <div class="text-sm font-medium">${message}</div>
            <button type="button" class="ml-auto -mx-1.5 -my-1.5 rounded-lg focus:ring-2 focus:ring-white p-1.5 hover:bg-white/20 inline-flex h-6 w-6" onclick="this.parentElement.remove()">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', html);
    if (typeof lucide !== 'undefined') lucide.createIcons();
    
    // Auto hide after 3 seconds
    setTimeout(() => {
        const toastEl = document.getElementById(id);
        if (toastEl) toastEl.remove();
    }, 3000);
}

/* ----------- Loading States ----------- */
function showLoadingState(isLoading, page = 'dashboard') {
    // For multi-page navigation, we need to find the current page element differently
    let pageElement;
    
    // Determine which page we're on based on the URL
    if (window.location.pathname.includes('trends.html')) {
        pageElement = document.querySelector('#main-content section'); // Trends page
    } else if (window.location.pathname.includes('alerts.html')) {
        pageElement = document.querySelector('#main-content section'); // Alerts page
    } else if (window.location.pathname.includes('settings.html')) {
        pageElement = document.querySelector('#main-content section'); // Settings page
    } else {
        pageElement = document.querySelector('#main-content section'); // Dashboard page (default)
    }
    
    if (!pageElement) {
        // Fallback to body if we can't find the section
        pageElement = document.body;
    }
    
    if (isLoading) {
        // Create loading indicator if it doesn't exist
        if (!loadingIndicators[page]) {
            loadingIndicators[page] = Utils.createLoadingIndicator();
        }
        
        // Add loading indicator to page
        if (!pageElement.querySelector('.loading-indicator')) {
            pageElement.appendChild(loadingIndicators[page]);
        }
        
        // Hide content while loading
        const contentElements = pageElement.querySelectorAll('.grid, .bg-white, .bg-slate-800');
        contentElements.forEach(el => el.style.opacity = '0.5');
    } else {
        // Remove loading indicator
        const loadingIndicator = pageElement.querySelector('.loading-indicator');
        if (loadingIndicator) {
            loadingIndicator.remove();
        }
        
        // Show content
        const contentElements = pageElement.querySelectorAll('.grid, .bg-white, .bg-slate-800');
        contentElements.forEach(el => el.style.opacity = '1');
    }
}

/* ----------- Sensor Update ----------- */
async function updateSensorReadings() {
    console.log('🔄 updateSensorReadings function called');
    try {
        console.log('Updating sensor readings...');
        
        // Show loading indicator
        const loadingEl = document.getElementById('loadingIndicator');
        if (loadingEl) {
            loadingEl.style.display = 'block';
        }
        
        const data = await fetchThingSpeakData();
        
        // Hide loading indicator
        if (loadingEl) {
            loadingEl.style.display = 'none';
        }
        
        if (!data) {
            console.log('No data received from ThingSpeak');
            updateConnectionStatus('error');
            return;
        }
        
        console.log('Received data from ThingSpeak:', data);
        console.log('Sensor values:', {
            moisture: data.soilMoisture,
            temp: data.temperature,
            humidity: data.humidity,
            light: data.lightIntensity
        });
        
        // Update cards with null safety checks
        console.log('🔍 Updating DOM elements...');
        const moistureEl = document.getElementById('soilMoistureValue');
        const tempEl = document.getElementById('temperatureValue');
        const humidEl = document.getElementById('humidityValue');
        const lightEl = document.getElementById('lightValue');
        
        console.log('DOM Elements Check:', {
            soilMoistureValue: !!moistureEl,
            temperatureValue: !!tempEl,
            humidityValue: !!humidEl,
            lightValue: !!lightEl
        });
        
        if (moistureEl) moistureEl.textContent = data.soilMoisture.toFixed(2);
        if (tempEl) tempEl.textContent = data.temperature.toFixed(2);
        if (humidEl) humidEl.textContent = data.humidity.toFixed(2);
        if (lightEl) lightEl.textContent = data.lightIntensity.toFixed(2);
        
        // Update progress bars with animations
        animateProgress('soilMoistureProgress', data.soilMoisture);
        animateProgress('temperatureProgress', data.temperature / 50 * 100);
        animateProgress('humidityProgress', data.humidity);
        animateProgress('lightProgress', data.lightIntensity / 10000 * 100);
        
        // Update last updated times with null safety
        const timeString = Utils.formatTime(data.createdAt);
        const lastUpdateEl = document.getElementById('lastUpdate');
        const lastUpdateMoistureEl = document.getElementById('lastUpdateMoisture');
        const lastUpdateTempEl = document.getElementById('lastUpdateTemperature');
        const lastUpdateHumidityEl = document.getElementById('lastUpdateHumidity');
        const lastUpdateLightEl = document.getElementById('lastUpdateLight');
        
        if (lastUpdateEl) lastUpdateEl.textContent = timeString;
        if (lastUpdateMoistureEl) lastUpdateMoistureEl.textContent = timeString;
        if (lastUpdateTempEl) lastUpdateTempEl.textContent = timeString;
        if (lastUpdateHumidityEl) lastUpdateHumidityEl.textContent = timeString;
        if (lastUpdateLightEl) lastUpdateLightEl.textContent = timeString;
        // document.getElementById('lastFetch').textContent = Utils.formatTime(new Date()); // Element doesn't exist
        
        // Update status indicators
        updateStatusIndicators(data);
        
        // Store current data for chart re-initialization
        window.currentData = data;
        window.currentDataTime = data.createdAt;
        
        // Update charts only when on trends page
        if (window.location.pathname.includes('trends.html')) {
            updateCharts(data, data.createdAt);
        }
        
        checkAlerts(data);
        updateConnectionStatus('connected');
        console.log('Sensor readings updated successfully');
    } catch (error) {
        console.error('Error updating sensor readings:', error);
        updateConnectionStatus('error');
        showErrorToast('Failed to update sensor readings. Please try again.');
    }
}

// Animate progress bars
function animateProgress(elementId, targetValue) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    const currentValue = parseFloat(element.style.width) || 0;
    const increment = (targetValue - currentValue) / 20; // 20 steps for smooth animation
    
    let step = 0;
    const animate = () => {
        step++;
        const newValue = currentValue + (increment * step);
        element.style.width = Math.max(0, Math.min(100, newValue)) + '%';
        
        if (step < 20) {
            requestAnimationFrame(animate);
        }
    };
    
    requestAnimationFrame(animate);
}

function updateConnectionStatus(status) {
    const statusElement = document.getElementById('connectionStatus');
    if (!statusElement) return;
    
    // Update global connection status
    connectionStatus = status;
    
    switch (status) {
        case 'connected':
            statusElement.textContent = 'Connected';
            statusElement.className = 'font-medium text-green-600';
            break;
        case 'connecting':
            statusElement.textContent = 'Connecting...';
            statusElement.className = 'font-medium text-yellow-600';
            break;
        case 'disconnected':
        case 'error':
            statusElement.textContent = 'Disconnected';
            statusElement.className = 'font-medium text-red-600';
            break;
        default:
            statusElement.textContent = status;
            statusElement.className = 'font-medium text-gray-600';
    }
    
    // If we have too many consecutive failures, show a warning
    if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
        showErrorToast(`Connection issues detected. Using simulated data. (${consecutiveFailures} consecutive failures)`);
    }
}

function updateStatusIndicators(data) {
    // Moisture status
    let moistureStatus = 'Normal';
    let moistureStatusClass = 'text-xs font-semibold px-2 py-1 rounded-full bg-primary-100 text-primary-800';
    if (data.soilMoisture < 20 || data.soilMoisture > 80) {
        moistureStatus = 'Critical';
        moistureStatusClass = 'text-xs font-semibold px-2 py-1 rounded-full bg-red-100 text-red-800';
    } else if (data.soilMoisture < 30 || data.soilMoisture > 70) {
        moistureStatus = 'Warning';
        moistureStatusClass = 'text-xs font-semibold px-2 py-1 rounded-full bg-yellow-100 text-yellow-800';
    }
    const moistureStatusElement = document.getElementById('moistureStatus');
    if (moistureStatusElement) {
        moistureStatusElement.textContent = moistureStatus;
        moistureStatusElement.className = moistureStatusClass;
    }
    
    // Temperature status
    let temperatureStatus = 'Normal';
    let temperatureStatusClass = 'text-xs font-semibold px-2 py-1 rounded-full bg-orange-100 text-orange-800';
    if (data.temperature < 10 || data.temperature > 35) {
        temperatureStatus = 'Critical';
        temperatureStatusClass = 'text-xs font-semibold px-2 py-1 rounded-full bg-red-100 text-red-800';
    } else if (data.temperature < 15 || data.temperature > 30) {
        temperatureStatus = 'Warning';
        temperatureStatusClass = 'text-xs font-semibold px-2 py-1 rounded-full bg-yellow-100 text-yellow-800';
    }
    const temperatureStatusElement = document.getElementById('temperatureStatus');
    if (temperatureStatusElement) {
        temperatureStatusElement.textContent = temperatureStatus;
        temperatureStatusElement.className = temperatureStatusClass;
    }
    
    // Humidity status
    let humidityStatus = 'Normal';
    let humidityStatusClass = 'text-xs font-semibold px-2 py-1 rounded-full bg-secondary-100 text-secondary-800';
    if (data.humidity < 30 || data.humidity > 80) {
        humidityStatus = 'Warning';
        humidityStatusClass = 'text-xs font-semibold px-2 py-1 rounded-full bg-yellow-100 text-yellow-800';
    }
    const humidityStatusElement = document.getElementById('humidityStatus');
    if (humidityStatusElement) {
        humidityStatusElement.textContent = humidityStatus;
        humidityStatusElement.className = humidityStatusClass;
    }
    
    // Light status (always normal for now)
    const lightStatusElement = document.getElementById('lightStatus');
    if (lightStatusElement) {
        lightStatusElement.textContent = 'Normal';
        lightStatusElement.className = 'text-xs font-semibold px-2 py-1 rounded-full bg-yellow-100 text-yellow-800';
    }
}


/* ----------- Data Export Functions ----------- */
// Add these new functions for data export

function exportToCSV() {
    if (!window.historicalData || window.historicalData.length === 0) {
        showErrorToast('No data available to export');
        return;
    }
    
    let csvContent = "Time,Soil Moisture (%),Temperature (°C),Humidity (%),Light Intensity (lux)\n";
    
    window.historicalData.forEach(entry => {
        csvContent += `${entry.time},"${entry.soilMoisture}","${entry.temperature}","${entry.humidity}","${entry.lightIntensity}"\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `agrisense_data_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showSuccessToast('Data exported as CSV successfully');
}

function exportToJSON() {
    if (!window.historicalData || window.historicalData.length === 0) {
        showErrorToast('No data available to export');
        return;
    }
    
    const dataStr = JSON.stringify(window.historicalData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `agrisense_data_${new Date().toISOString().slice(0, 10)}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showSuccessToast('Data exported as JSON successfully');
}

function exportToPDF() {
    showErrorToast('PDF export is not yet implemented. Please use CSV or JSON export.');
}

function printReport() {
    window.print();
}

/* ----------- Statistics Update Functions ----------- */
// Add this function to update statistics summary
function updateStatisticsSummary() {
    if (!window.historicalData || window.historicalData.length === 0) return;
    
    // Calculate statistics
    const soilMoistureValues = window.historicalData.map(d => d.soilMoisture);
    const temperatureValues = window.historicalData.map(d => d.temperature);
    const humidityValues = window.historicalData.map(d => d.humidity);
    const lightValues = window.historicalData.map(d => d.lightIntensity);
    
    // Helper function to calculate min, max, and average
    const calculateStats = (values) => {
        const min = Math.min(...values);
        const max = Math.max(...values);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        return { min, max, avg };
    };
    
    const soilStats = calculateStats(soilMoistureValues);
    const tempStats = calculateStats(temperatureValues);
    const humidityStats = calculateStats(humidityValues);
    const lightStats = calculateStats(lightValues);
    
    // Update DOM elements
    document.getElementById('avgTemp').textContent = tempStats.avg.toFixed(2);
    document.getElementById('minTemp').textContent = tempStats.min.toFixed(2);
    document.getElementById('maxTemp').textContent = tempStats.max.toFixed(2);
    
    document.getElementById('avgHumidity').textContent = humidityStats.avg.toFixed(2);
    document.getElementById('minHumidity').textContent = humidityStats.min.toFixed(2);
    document.getElementById('maxHumidity').textContent = humidityStats.max.toFixed(2);
    
    document.getElementById('avgMoisture').textContent = soilStats.avg.toFixed(2);
    document.getElementById('minMoisture').textContent = soilStats.min.toFixed(2);
    document.getElementById('maxMoisture').textContent = soilStats.max.toFixed(2);
    
    document.getElementById('avgLight').textContent = lightStats.avg.toFixed(2);
    document.getElementById('minLight').textContent = lightStats.min.toFixed(2);
    document.getElementById('maxLight').textContent = lightStats.max.toFixed(2);
}

/* ----------- Charts Update ----------- */
function updateCharts(data, time) {
    // Format time in 12-hour format
    const label = Utils.formatTime12Hour(time);
    
    // Limit data points to prevent overcrowding
    [moistureChart, tempChart, humidityChart, lightChart, allSensorsChart].forEach(chart => {
        if (chart && chart.data.labels.length >= 20) {
            chart.data.labels.shift();
            chart.data.datasets.forEach(ds => ds.data.shift());
        }
    });
    
    // Update moisture chart
    if (moistureChart) {
        moistureChart.data.labels.push(label);
        moistureChart.data.datasets[0].data.push(data.soilMoisture);
        moistureChart.update('none'); // No animation for real-time updates
    }
    
    // Update temperature chart
    if (tempChart) {
        tempChart.data.labels.push(label);
        tempChart.data.datasets[0].data.push(data.temperature);
        tempChart.update('none');
    }
    
    // Update humidity chart
    if (humidityChart) {
        humidityChart.data.labels.push(label);
        humidityChart.data.datasets[0].data.push(data.humidity);
        humidityChart.update('none');
    }
    
    // Update light chart
    if (lightChart) {
        lightChart.data.labels.push(label);
        lightChart.data.datasets[0].data.push(data.lightIntensity);
        lightChart.update('none');
    }
    
    // Update all sensors chart
    if (allSensorsChart) {
        allSensorsChart.data.labels.push(label);
        allSensorsChart.data.datasets[0].data.push(data.soilMoisture);
        allSensorsChart.data.datasets[1].data.push(data.temperature);
        allSensorsChart.data.datasets[2].data.push(data.humidity);
        allSensorsChart.data.datasets[3].data.push(data.lightIntensity);
        allSensorsChart.update('none');
    }
    
    // Store historical data for export
    if (!window.historicalData) window.historicalData = [];
    window.historicalData.push({
        time: Utils.formatDate(time),
        soilMoisture: data.soilMoisture,
        temperature: data.temperature,
        humidity: data.humidity,
        lightIntensity: data.lightIntensity
    });
    
    // Limit historical data to 100 entries
    if (window.historicalData.length > 100) {
        window.historicalData.shift();
    }
    
    // Update statistics summary
    updateStatisticsSummary();
}

// Update chart colors when theme changes
function updateChartColors() {
    if (moistureChart) moistureChart.destroy();
    if (tempChart) tempChart.destroy();
    if (humidityChart) humidityChart.destroy();
    if (lightChart) lightChart.destroy();
    
    // Reinitialize charts with new colors
    if (window.location.pathname.includes('trends.html')) {
        initializeCharts();
        // Re-populate with existing data
        if (window.currentData) {
            updateCharts(window.currentData, window.currentDataTime);
        }
    }
}

/* ===================================================
   NEW POP-UP + LOCAL-STORAGE ALERTS
   =================================================== */
const ALERT_KEY = 'agrisenseAlerts';
const SAFE = {
    soil: [20, 80],
    temp: [10, 35],
    hum: [30, 80],
    light: [1000, 10000]
};

// Store recent alerts to prevent duplicates
let recentAlerts = new Set();

// Store alert statistics
let alertStats = {
    critical: 0,
    warning: 0,
    resolved: 0
};

// Store active alerts
let activeAlerts = [];

function checkAlerts(data) {
    const now = Utils.formatDate(new Date());
    let alerts = [];
    activeAlerts = []; // Reset active alerts
    
    // Check for alerts
    if (data.soilMoisture < SAFE.soil[0]) {
        const alert = {type: 'critical', sensor: 'Soil Moisture', message: `Soil moisture too LOW (${data.soilMoisture}%)`, value: data.soilMoisture, unit: '%'};
        alerts.push(alert);
        activeAlerts.push(alert);
    } else if (data.soilMoisture > SAFE.soil[1]) {
        const alert = {type: 'critical', sensor: 'Soil Moisture', message: `Soil moisture too HIGH (${data.soilMoisture}%)`, value: data.soilMoisture, unit: '%'};
        alerts.push(alert);
        activeAlerts.push(alert);
    } else if (data.soilMoisture < SAFE.soil[0] + 10 || data.soilMoisture > SAFE.soil[1] - 10) {
        const alert = {type: 'warning', sensor: 'Soil Moisture', message: `Soil moisture approaching limit (${data.soilMoisture}%)`, value: data.soilMoisture, unit: '%'};
        alerts.push(alert);
        activeAlerts.push(alert);
    }
    
    if (data.temperature < SAFE.temp[0]) {
        const alert = {type: 'critical', sensor: 'Temperature', message: `Temperature too LOW (${data.temperature}°C)`, value: data.temperature, unit: '°C'};
        alerts.push(alert);
        activeAlerts.push(alert);
    } else if (data.temperature > SAFE.temp[1]) {
        const alert = {type: 'critical', sensor: 'Temperature', message: `Temperature too HIGH (${data.temperature}°C)`, value: data.temperature, unit: '°C'};
        alerts.push(alert);
        activeAlerts.push(alert);
    } else if (data.temperature < SAFE.temp[0] + 5 || data.temperature > SAFE.temp[1] - 5) {
        const alert = {type: 'warning', sensor: 'Temperature', message: `Temperature approaching limit (${data.temperature}°C)`, value: data.temperature, unit: '°C'};
        alerts.push(alert);
        activeAlerts.push(alert);
    }
    
    if (data.humidity < SAFE.hum[0]) {
        const alert = {type: 'warning', sensor: 'Humidity', message: `Humidity too LOW (${data.humidity}%)`, value: data.humidity, unit: '%'};
        alerts.push(alert);
        activeAlerts.push(alert);
    } else if (data.humidity > SAFE.hum[1]) {
        const alert = {type: 'warning', sensor: 'Humidity', message: `Humidity too HIGH (${data.humidity}%)`, value: data.humidity, unit: '%'};
        alerts.push(alert);
        activeAlerts.push(alert);
    }
    
    if (data.lightIntensity < SAFE.light[0]) {
        const alert = {type: 'warning', sensor: 'Light Intensity', message: `Light intensity too LOW (${data.lightIntensity} lux)`, value: data.lightIntensity, unit: 'lux'};
        alerts.push(alert);
        activeAlerts.push(alert);
    } else if (data.lightIntensity > SAFE.light[1]) {
        const alert = {type: 'warning', sensor: 'Light Intensity', message: `Light intensity too HIGH (${data.lightIntensity} lux)`, value: data.lightIntensity, unit: 'lux'};
        alerts.push(alert);
        activeAlerts.push(alert);
    }

    // Update alert statistics
    updateAlertStats();
    
    // Render active alerts
    renderActiveAlerts();
    
    alerts.forEach(item => {
        const msg = item.message;
        
        // Create a unique key for the alert
        const alertKey = `${item.sensor}-${item.type}-${Math.floor(item.value)}`;
        
        // Check if this alert was recently shown
        if (!recentAlerts.has(alertKey)) {
            // Add to recent alerts
            recentAlerts.add(alertKey);
            
            // Show toast for 5 seconds
            showToast(msg, 5000, item.type);
            
            // Save to history
            saveAlert(now, msg, item.type, item.sensor);
            
            // Remove from recent alerts after 1 minute to allow re-alerting
            setTimeout(() => {
                recentAlerts.delete(alertKey);
            }, 60000);
        }
    });
    
    renderAlertHistory();
}

// Update alert statistics
function updateAlertStats() {
    alertStats.critical = activeAlerts.filter(alert => alert.type === 'critical').length;
    alertStats.warning = activeAlerts.filter(alert => alert.type === 'warning').length;
    
    // Update DOM elements
    document.getElementById('criticalAlertsCount').textContent = alertStats.critical;
    document.getElementById('warningAlertsCount').textContent = alertStats.warning;
    
    // Get resolved alerts from localStorage
    const allAlerts = JSON.parse(localStorage.getItem(ALERT_KEY) || '[]');
    alertStats.resolved = allAlerts.length - activeAlerts.length;
    document.getElementById('resolvedAlertsCount').textContent = Math.max(0, alertStats.resolved);
}

// Render active alerts
function renderActiveAlerts() {
    const container = document.getElementById('activeAlertsContainer');
    
    if (activeAlerts.length === 0) {
        container.innerHTML = '<div class="text-center py-8 text-gray-500">No active alerts.</div>';
        return;
    }
    
    container.innerHTML = activeAlerts.map(alert => {
        const icon = alert.type === 'critical' ? 'alert-triangle' : 'alert-circle';
        const bgColor = alert.type === 'critical' ? 'bg-red-100' : 'bg-yellow-100';
        const textColor = alert.type === 'critical' ? 'text-red-600' : 'text-yellow-600';
        
        return `
            <div class="flex items-start p-4 rounded-lg border border-gray-200 mb-3 ${bgColor}">
                <i data-lucide="${icon}" class="w-5 h-5 mt-0.5 mr-3 ${textColor}"></i>
                <div class="flex-1">
                    <div class="flex items-center">
                        <span class="font-medium text-gray-900">${alert.sensor}</span>
                        <span class="ml-2 px-2 py-1 text-xs rounded-full bg-primary-100 text-gray-700">
                            ${alert.sensor}
                        </span>
                    </div>
                    <p class="text-sm text-gray-600 mt-1">${alert.message}</p>
                </div>
                <button class="resolve-alert-btn ml-2 p-1 text-gray-500 hover:text-gray-700" data-alert="${alert.sensor}-${alert.type}-${alert.value}">
                    <i data-lucide="check-circle" class="w-5 h-5"></i>
                </button>
            </div>
        `;
    }).join('');
    
    // Initialize Lucide icons
    if (typeof lucide !== 'undefined') lucide.createIcons();
    
    // Add event listeners for resolve buttons
    document.querySelectorAll('.resolve-alert-btn').forEach(button => {
        button.addEventListener('click', function() {
            const alertId = this.getAttribute('data-alert');
            resolveAlert(alertId);
        });
    });
}

// Resolve an alert
function resolveAlert(alertId) {
    // Remove from active alerts
    activeAlerts = activeAlerts.filter(alert => {
        const id = `${alert.sensor}-${alert.type}-${alert.value}`;
        return id !== alertId;
    });
    
    // Update stats and re-render
    updateAlertStats();
    renderActiveAlerts();
    
    showSuccessToast('Alert resolved successfully.');
}

// Save alert to history
function saveAlert(time, text, type, sensor) {
    let alerts = JSON.parse(localStorage.getItem(ALERT_KEY) || '[]');
    
    // Add timestamp for auto-deletion
    const alertEntry = {
        time: time,
        text: text,
        type: type,
        sensor: sensor,
        timestamp: Date.now(),
        resolved: false
    };
    
    alerts.unshift(alertEntry);
    alerts = alerts.slice(0, 50);
    localStorage.setItem(ALERT_KEY, JSON.stringify(alerts));
}

/* ---- Toast Notification ---- */
function showToast(message, duration = 5000, type = 'error') {
    const id = 'toast' + Date.now();
    const bgColor = type === 'critical' ? 'bg-red-500' : type === 'warning' ? 'bg-yellow-500' : 'bg-green-500';
    const icon = type === 'critical' ? 'alert-triangle' : type === 'warning' ? 'alert-circle' : 'check-circle';
    
    const html = `
        <div id="${id}" class="flex items-center p-4 mb-4 text-white rounded-lg shadow ${bgColor} animate-fade-in-up">
            <i data-lucide="${icon}" class="w-5 h-5 mr-2"></i>
            <div class="text-sm font-medium">${message}</div>
            <button type="button" class="ml-auto -mx-1.5 -my-1.5 rounded-lg focus:ring-2 focus:ring-white p-1.5 hover:bg-white/20 inline-flex h-6 w-6" onclick="this.parentElement.remove()">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', html);
    if (typeof lucide !== 'undefined') lucide.createIcons();
    
    // Auto hide after specified duration
    setTimeout(() => {
        const toastEl = document.getElementById(id);
        if (toastEl) toastEl.remove();
    }, duration);
}

/* ---- LocalStorage with Auto-delete ---- */
function saveAlert(time, text) {
    let alerts = JSON.parse(localStorage.getItem(ALERT_KEY) || '[]');
    
    // Add timestamp for auto-deletion
    const alertEntry = {
        time: time,
        text: text,
        timestamp: Date.now()
    };
    
    alerts.unshift(alertEntry);
    alerts = alerts.slice(0, 50);
    localStorage.setItem(ALERT_KEY, JSON.stringify(alerts));
}

// Function to clean old alerts (older than 1 week)
function cleanOldAlerts() {
    let alerts = JSON.parse(localStorage.getItem(ALERT_KEY) || '[]');
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000); // 1 week in milliseconds
    
    // Filter out alerts older than 1 week
    alerts = alerts.filter(alert => alert.timestamp > oneWeekAgo);
    
    localStorage.setItem(ALERT_KEY, JSON.stringify(alerts));
}

function renderAlertHistory() {
    // Safety check - ensure alertHistoryBox exists
    if (!alertHistoryBox) {
        alertHistoryBox = document.getElementById('alertHistoryBox');
        if (!alertHistoryBox) {
            console.log('Alert history box not found');
            return;
        }
    }
    
    const alerts = JSON.parse(localStorage.getItem(ALERT_KEY) || '[]');
    
    if (!alerts.length) {
        alertHistoryBox.innerHTML = '<div class="text-center py-8 text-gray-500">No alerts yet.</div>';
        return;
    }
    
    alertHistoryBox.innerHTML = alerts.map(alert => {
        const icon = alert.type === 'critical' ? 'alert-triangle' : alert.type === 'warning' ? 'alert-circle' : 'check-circle';
        const textColor = alert.type === 'critical' ? 'text-red-600' : alert.type === 'warning' ? 'text-yellow-600' : 'text-green-600';
        
        return `
            <div class="border-b border-gray-200 pb-3 mb-3 last:border-0 last:pb-0 last:mb-0">
                <div class="flex items-center">
                    <i data-lucide="${icon}" class="w-4 h-4 mr-2 ${textColor}"></i>
                    <div class="text-xs text-gray-500">${alert.time}</div>
                    <div class="ml-2 text-xs px-2 py-1 rounded-full bg-primary-100 text-gray-700">
                        ${alert.sensor}
                    </div>
                </div>
                <div class="mt-1">${alert.text}</div>
            </div>
        `;
    }).join('');
    
    // Initialize Lucide icons
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// Clear all alerts
function clearAllAlerts() {
    localStorage.removeItem(ALERT_KEY);
    renderAlertHistory();
    // Also clear recent alerts
    recentAlerts.clear();
    // Clear active alerts
    activeAlerts = [];
    updateAlertStats();
    renderActiveAlerts();
    showSuccessToast('Alert history cleared successfully.');
}

// Clear resolved alerts
function clearResolvedAlerts() {
    let alerts = JSON.parse(localStorage.getItem(ALERT_KEY) || '[]');
    // Keep only active alerts (this is a simplified approach)
    alerts = alerts.filter(alert => !alert.resolved);
    localStorage.setItem(ALERT_KEY, JSON.stringify(alerts));
    renderAlertHistory();
    showSuccessToast('Resolved alerts cleared successfully.');
}

// Manage alerts (placeholder function)
function manageAlerts() {
    showSuccessToast('Alert management feature is being developed');
}

/* ----------- Alert Management ----------- */
// Enhance the alert system with management features

/* ----------- Uptime ----------- */
function updateUptime() {
    const diff = new Date() - startTime;
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const uptimeElement = document.getElementById('uptime');
    if (uptimeElement) {
        uptimeElement.textContent = 
            `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    } else {
        console.log('Uptime element not found');
    }

}