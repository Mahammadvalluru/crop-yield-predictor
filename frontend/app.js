// AgroPredict AI - Frontend Logic Controller

// State Management
let currentView = 'dashboard';
let savedLands = [];
let savedHistory = [];
let cropComparisonChart = null;
let rainfallChart = null;
let pesticideChart = null;

// DOM Elements
const views = {
    dashboard: document.getElementById('view-dashboard'),
    predictor: document.getElementById('view-predictor'),
    lands: document.getElementById('view-lands'),
    history: document.getElementById('view-history'),
    insights: document.getElementById('view-insights')
};

const navButtons = {
    dashboard: document.getElementById('btn-nav-dashboard'),
    predictor: document.getElementById('btn-nav-predictor'),
    lands: document.getElementById('btn-nav-lands'),
    history: document.getElementById('btn-nav-history'),
    insights: document.getElementById('btn-nav-insights')
};

const pageTitle = document.getElementById('page-title');
const pageSubtitle = document.getElementById('page-subtitle');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const yieldForm = document.getElementById('yield-predict-form');
const landForm = document.getElementById('register-land-form');
const selectLandProfile = document.getElementById('select-land-profile');

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    setupNavigation();
    setupThemeToggle();
    fetchLands();
    fetchHistory();
    
    // Bind button on dashboard
    document.getElementById('btn-dash-start-predict').addEventListener('click', () => {
        switchView('predictor');
    });

    // Predictor autofill listener
    selectLandProfile.addEventListener('change', handleLandAutofill);

    // Predict form submission
    yieldForm.addEventListener('submit', handlePredictionSubmit);

    // Land register form submission
    landForm.addEventListener('submit', handleLandRegisterSubmit);

    // Clear history listener
    document.getElementById('btn-clear-all-history').addEventListener('click', handleClearAllHistory);
});

// View Routing System
function setupNavigation() {
    Object.keys(navButtons).forEach(viewName => {
        navButtons[viewName].addEventListener('click', (e) => {
            e.preventDefault();
            switchView(viewName);
        });
    });
}

function switchView(viewName) {
    // Deactivate previous
    Object.keys(views).forEach(name => {
        views[name].classList.remove('active');
        navButtons[name].classList.remove('active');
    });

    // Activate current
    views[viewName].classList.add('active');
    navButtons[viewName].classList.add('active');
    currentView = viewName;

    // Header descriptions
    const titles = {
        dashboard: { title: "Agricultural Dashboard", subtitle: "Real-time farming insights and yield intelligence." },
        predictor: { title: "Crop Yield Predictor", subtitle: "Input climate and soil analytics to run the predictive model." },
        lands: { title: "My Land Profiles", subtitle: "Add and audit soil nutrient properties of your plots." },
        history: { title: "Forecast Audit Log", subtitle: "Historical records of previous predictions and recommendations." },
        insights: { title: "Soil & Weather Analytics", subtitle: "Visualization parameters demonstrating agricultural influence." }
    };

    pageTitle.textContent = titles[viewName].title;
    pageSubtitle.textContent = titles[viewName].subtitle;

    // Initialize/Refresh charts on Insights tab
    if (viewName === 'insights') {
        renderCharts();
    }
}

// Light / Dark Theme Toggler
function setupThemeToggle() {
    themeToggleBtn.addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        const icon = themeToggleBtn.querySelector('i');
        if (document.body.classList.contains('light-theme')) {
            icon.className = 'fa-solid fa-sun';
        } else {
            icon.className = 'fa-solid fa-moon';
        }
        // Refresh charts color themes if inside insights view
        if (currentView === 'insights') {
            renderCharts();
        }
    });
}

// Fetch Lands API
async function fetchLands() {
    try {
        const response = await fetch('./backend/lands.php');
        if (!response.ok) throw new Error('HTTP error ' + response.status);
        savedLands = await response.json();
        
        updateLandsUI();
        populateLandDropdown();
        updateDashboardLands();
        updateDashboardStats();
    } catch (error) {
        console.error('Error fetching lands:', error);
        showListError('lands-grid', 'Failed to retrieve saved land profiles.');
    }
}

// Fetch Predictions History API
async function fetchHistory() {
    try {
        const response = await fetch('./backend/history.php');
        if (!response.ok) throw new Error('HTTP error ' + response.status);
        savedHistory = await response.json();
        
        updateHistoryUI();
        updateDashboardStats();
    } catch (error) {
        console.error('Error fetching prediction history:', error);
        showListError('history-table-body', 'Failed to retrieve forecast records.');
    }
}

// Update Dashboard Statistics Card
function updateDashboardStats() {
    // Total land area sum
    const totalArea = savedLands.reduce((acc, curr) => acc + parseFloat(curr.area), 0);
    document.getElementById('val-total-land').textContent = totalArea.toFixed(1) + " Ha";

    // Calculation count
    document.getElementById('val-saved-calcs').textContent = savedHistory.length;

    // Latest predicted yield
    const latestYield = document.getElementById('val-latest-yield');
    if (savedHistory.length > 0) {
        latestYield.textContent = parseFloat(savedHistory[0].predicted_yield).toFixed(2) + " t/ha";
    } else {
        latestYield.textContent = "-- t/ha";
    }
}

// Render lands list on Dashboard
function updateDashboardLands() {
    const listContainer = document.getElementById('dashboard-lands-list');
    if (savedLands.length === 0) {
        listContainer.innerHTML = '<div class="list-placeholder">No registered land profiles. Navigate to "My Lands" to add your field plots.</div>';
        return;
    }

    listContainer.innerHTML = savedLands.slice(0, 3).map(land => `
        <div class="quick-item">
            <div class="quick-item-info">
                <h4>${escapeHtml(land.name)}</h4>
                <p>${escapeHtml(land.location)} • ${parseFloat(land.area).toFixed(1)} Ha (${escapeHtml(land.soil_type)})</p>
            </div>
            <div class="quick-item-action" onclick="analyzeLandDirectly(${land.id})" title="Select for prediction">
                <i class="fa-solid fa-circle-play"></i>
            </div>
        </div>
    `).join('');
}

// Render lands on "My Lands" screen
function updateLandsUI() {
    const landsGrid = document.getElementById('lands-grid');
    if (savedLands.length === 0) {
        landsGrid.innerHTML = '<div class="list-placeholder">No registered land profiles yet. Use the registration panel to create.</div>';
        return;
    }

    landsGrid.innerHTML = savedLands.map(land => `
        <div class="land-card">
            <div class="land-card-header">
                <div>
                    <h4>${escapeHtml(land.name)}</h4>
                    <span class="loc">${escapeHtml(land.location)}</span>
                </div>
                <button class="land-btn-delete" onclick="handleDeleteLand(${land.id})" title="Delete Land">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
            <div class="land-card-body">
                <div>Area: <span>${parseFloat(land.area).toFixed(1)} Ha</span></div>
                <div>pH Level: <span>${parseFloat(land.soil_ph).toFixed(1)}</span></div>
                <div>Nitrogen: <span>${parseFloat(land.nitrogen).toFixed(0)}</span></div>
                <div>Phosphorus: <span>${parseFloat(land.phosphorus).toFixed(0)}</span></div>
                <div>Potassium: <span>${parseFloat(land.potassium).toFixed(0)}</span></div>
            </div>
            <div class="land-card-footer">
                <span class="soil-tag">${escapeHtml(land.soil_type)}</span>
                <button class="btn btn-primary btn-analyze" onclick="analyzeLandDirectly(${land.id})">
                    <i class="fa-solid fa-calculator"></i> Run ML Model
                </button>
            </div>
        </div>
    `).join('');
}

// Populate the Predict form dropdown selection
function populateLandDropdown() {
    selectLandProfile.innerHTML = '<option value="">-- Manual Input (No Saved Land selected) --</option>' + 
        savedLands.map(land => `
            <option value="${land.id}">${escapeHtml(land.name)} (${escapeHtml(land.location)})</option>
        `).join('');
}

// Render predictions history on table
function updateHistoryUI() {
    const tableBody = document.getElementById('history-table-body');
    if (savedHistory.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="9" class="list-placeholder">No historical calculation records found. Run predictions to compile logs.</td></tr>';
        return;
    }

    tableBody.innerHTML = savedHistory.map(record => {
        const dateFormatted = new Date(record.prediction_date).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        
        const landLabel = record.land_name ? escapeHtml(record.land_name) : 'Ad-hoc Plot';
        
        return `
            <tr>
                <td>${dateFormatted}</td>
                <td>${landLabel}</td>
                <td><span class="badge">${escapeHtml(record.crop_type)}</span></td>
                <td>${parseFloat(record.temperature).toFixed(1)}°C</td>
                <td>${parseFloat(record.rainfall).toFixed(0)} mm</td>
                <td>${parseFloat(record.n).toFixed(0)}-${parseFloat(record.p).toFixed(0)}-${parseFloat(record.k).toFixed(0)}</td>
                <td>${parseFloat(record.pesticide_qty).toFixed(1)}</td>
                <td class="highlight-yield">${parseFloat(record.predicted_yield).toFixed(2)} t/ha</td>
                <td>
                    <button class="land-btn-delete" onclick="handleDeleteHistory(${record.id})" title="Delete entry">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Autofill action in Predict Yield View
function handleLandAutofill() {
    const landId = selectLandProfile.value;
    if (!landId) {
        // Clear soil inputs
        document.getElementById('input-ph').value = "6.5";
        document.getElementById('input-n').value = "90";
        document.getElementById('input-p').value = "50";
        document.getElementById('input-k').value = "50";
        return;
    }

    const land = savedLands.find(l => l.id == landId);
    if (land) {
        document.getElementById('input-ph').value = land.soil_ph;
        document.getElementById('input-n').value = land.nitrogen;
        document.getElementById('input-p').value = land.phosphorus;
        document.getElementById('input-k').value = land.potassium;
        document.getElementById('input-area').value = land.area;
    }
}

// Trigger prediction directly from Land Profile Cards
function analyzeLandDirectly(landId) {
    switchView('predictor');
    selectLandProfile.value = landId;
    handleLandAutofill();
}

// Submit predictor calculations
async function handlePredictionSubmit(e) {
    e.preventDefault();
    
    const submitBtn = document.getElementById('btn-submit-predict');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Processing Model Forecast...';

    const payload = {
        crop_type: document.getElementById('input-crop').value,
        temperature: parseFloat(document.getElementById('input-temp').value),
        rainfall: parseFloat(document.getElementById('input-rain').value),
        humidity: parseFloat(document.getElementById('input-humidity').value),
        ph: parseFloat(document.getElementById('input-ph').value),
        n: parseFloat(document.getElementById('input-n').value),
        p: parseFloat(document.getElementById('input-p').value),
        k: parseFloat(document.getElementById('input-k').value),
        pesticide_qty: parseFloat(document.getElementById('input-pesticide').value),
        fertilizer_qty: parseFloat(document.getElementById('input-fertilizer').value),
        land_id: selectLandProfile.value ? parseInt(selectLandProfile.value) : null
    };

    try {
        const response = await fetch('./backend/predict.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Network error executing predict.php');
        const result = await response.json();

        displayPredictionResult(result, payload.input_area || parseFloat(document.getElementById('input-area').value));
        fetchHistory(); // refresh logs & stats
        
    } catch (error) {
        console.error('Error running yield predictor:', error);
        alert('Prediction run failed. Please verify simulator is active.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-calculator"></i> Run Prediction Model';
    }
}

// Show Prediction Output Report
function displayPredictionResult(result, areaVal) {
    const resultPanel = document.getElementById('prediction-result-panel');
    
    // Clear placeholder
    const placeholder = resultPanel.querySelector('.result-placeholder');
    if (placeholder) placeholder.style.display = 'none';

    const displayDiv = resultPanel.querySelector('.result-display');
    displayDiv.style.display = 'flex';

    // Set Values
    const yieldPerHa = parseFloat(result.predicted_yield);
    const totalYieldVal = yieldPerHa * areaVal;
    
    document.getElementById('res-yield-ha').textContent = yieldPerHa.toFixed(2);
    document.getElementById('res-yield-total').textContent = totalYieldVal.toFixed(2) + " Tons";
    document.getElementById('res-area-val').textContent = areaVal.toFixed(1);

    // Risks
    const dRisk = document.getElementById('res-risk-drought');
    dRisk.textContent = result.drought_risk;
    dRisk.className = 'risk-status ' + result.drought_risk.toLowerCase();

    const pRisk = document.getElementById('res-risk-pest');
    pRisk.textContent = result.pest_risk;
    pRisk.className = 'risk-status ' + result.pest_risk.toLowerCase();

    // Food Security Index Count (Assume 1 family requires ~0.4 Tons of staple grains annually)
    const grainDemandPerFamily = 0.4;
    const familiesMet = Math.max(1, Math.round(totalYieldVal / grainDemandPerFamily));
    document.getElementById('res-food-security-count').textContent = familiesMet;

    // Actionable Recommendations
    const adviceList = document.getElementById('res-advice-list');
    adviceList.innerHTML = result.recommendations.map(adv => `
        <li>${escapeHtml(adv)}</li>
    `).join('');

    // Model source
    document.getElementById('res-model-source').textContent = result.model_source;
}

// Add New Land Submit
async function handleLandRegisterSubmit(e) {
    e.preventDefault();
    
    const payload = {
        name: document.getElementById('land-name').value,
        location: document.getElementById('land-location').value,
        soil_type: document.getElementById('land-soil-type').value,
        area: parseFloat(document.getElementById('land-area').value),
        soil_ph: parseFloat(document.getElementById('land-ph').value),
        nitrogen: parseFloat(document.getElementById('land-n').value),
        phosphorus: parseFloat(document.getElementById('land-p').value),
        potassium: parseFloat(document.getElementById('land-k').value)
    };

    try {
        const response = await fetch('./backend/lands.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Failed to register land profile');
        
        // Reset form & reload
        landForm.reset();
        fetchLands();
        alert('Land plot registered successfully.');
        
    } catch (error) {
        console.error('Error saving land profile:', error);
        alert('Failed to register land plot. Please try again.');
    }
}

// Delete Land Handler
async function handleDeleteLand(landId) {
    if (!confirm('Are you sure you want to delete this land profile? All associated prediction reports will remain unchanged.')) return;

    try {
        const response = await fetch('./backend/lands.php', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ land_id: landId })
        });

        if (!response.ok) throw new Error('Deletion request failed');
        fetchLands();
        
    } catch (error) {
        console.error('Error deleting land:', error);
        alert('Failed to delete land profile.');
    }
}

// Delete Single History Log
async function handleDeleteHistory(predictionId) {
    if (!confirm('Are you sure you want to remove this calculation from the logs?')) return;

    try {
        const response = await fetch('./backend/history.php', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prediction_id: predictionId })
        });

        if (!response.ok) throw new Error('Deletion request failed');
        fetchHistory();
        
    } catch (error) {
        console.error('Error deleting history entry:', error);
        alert('Failed to delete calculation log.');
    }
}

// Clear All history records
async function handleClearAllHistory() {
    if (!confirm('Are you sure you want to wipe all prediction logs? This action is irreversible.')) return;

    try {
        const response = await fetch('./backend/history.php', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}) // empty wipes all
        });

        if (!response.ok) throw new Error('Clear history request failed');
        fetchHistory();
        
    } catch (error) {
        console.error('Error clearing history:', error);
        alert('Failed to clear prediction logs.');
    }
}

// Helper: Show error label
function showListError(containerId, message) {
    const elem = document.getElementById(containerId);
    if (elem) {
        elem.innerHTML = `<div class="list-placeholder error"><i class="fa-solid fa-circle-exclamation"></i> ${message}</div>`;
    }
}

// Helper: Escape HTML string safety
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

// --- ANALYTICS AND CHARTS SYSTEM (Chart.js implementation) ---

function getThemeColors() {
    const isLight = document.body.classList.contains('light-theme');
    return {
        text: isLight ? '#4B5563' : '#9CA3AF',
        grid: isLight ? '#E5E7EB' : 'rgba(255, 255, 255, 0.05)',
        accent: '#10B981',
        secondary: '#3B82F6',
        warning: '#F59E0B'
    };
}

function renderCharts() {
    const colors = getThemeColors();
    const defaults = {
        color: colors.text,
        font: { family: 'Inter, sans-serif' },
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { color: colors.grid }, ticks: { color: colors.text } },
            y: { grid: { color: colors.grid }, ticks: { color: colors.text } }
        }
    };

    // Chart 1: Crop Comparison (Bar Chart)
    const ctxCrop = document.getElementById('chart-crop-comparison').getContext('2d');
    if (cropComparisonChart) cropComparisonChart.destroy();
    
    // Simulate yields for Rice, Wheat, Maize, Potatoes, Cotton based on current form parameters
    const mockTemp = parseFloat(document.getElementById('input-temp').value) || 22;
    const mockRain = parseFloat(document.getElementById('input-rain').value) || 850;
    const mockPh = parseFloat(document.getElementById('input-ph').value) || 6.5;
    const mockPest = parseFloat(document.getElementById('input-pesticide').value) || 8;
    const mockN = parseFloat(document.getElementById('input-n').value) || 90;
    const mockP = parseFloat(document.getElementById('input-p').value) || 50;
    const mockK = parseFloat(document.getElementById('input-k').value) || 50;

    // Direct helper calculations to create relative charts
    const calculateYieldSim = (crop) => {
        let base = 3.5, ideal_ph = 6.5, opt_n = 90, opt_p = 50, opt_k = 50, opt_pest = 10;
        let temp_loss = 0.01, rain_loss = 0.000002;
        if (crop === "Rice") { base = 4.8; ideal_ph = 6.0; opt_n = 80; opt_p = 40; opt_k = 40; opt_pest = 12; temp_loss = 0.01 * Math.pow(mockTemp - 28.5, 2); rain_loss = 0.000001 * Math.pow(mockRain - 1600, 2); }
        else if (crop === "Wheat") { base = 3.9; ideal_ph = 6.5; opt_n = 100; opt_p = 50; opt_k = 40; opt_pest = 8; temp_loss = 0.015 * Math.pow(mockTemp - 18, 2); rain_loss = 0.0000025 * Math.pow(mockRain - 700, 2); }
        else if (crop === "Maize") { base = 5.8; ideal_ph = 6.2; opt_n = 120; opt_p = 60; opt_k = 50; opt_pest = 10; temp_loss = 0.012 * Math.pow(mockTemp - 24, 2); rain_loss = 0.0000015 * Math.pow(mockRain - 1000, 2); }
        else if (crop === "Potatoes") { base = 21.5; ideal_ph = 5.5; opt_n = 120; opt_p = 80; opt_k = 100; opt_pest = 15; temp_loss = 0.02 * Math.pow(mockTemp - 15, 2); rain_loss = 0.000003 * Math.pow(mockRain - 700, 2); }
        else if (crop === "Cotton") { base = 2.4; ideal_ph = 7.0; opt_n = 90; opt_p = 45; opt_k = 45; opt_pest = 14; temp_loss = 0.01 * Math.pow(mockTemp - 26.5, 2); rain_loss = 0.000002 * Math.pow(mockRain - 800, 2); }

        let n_factor = Math.max(0.4, Math.min(1.2, 1.0 - 0.0005 * Math.pow(mockN - opt_n, 2)));
        let p_factor = Math.max(0.5, Math.min(1.2, 1.0 - 0.001 * Math.pow(mockP - opt_p, 2)));
        let k_factor = Math.max(0.5, Math.min(1.2, 1.0 - 0.001 * Math.pow(mockK - opt_k, 2)));
        let ph_factor = Math.max(0.3, Math.min(1.1, 1.0 - 0.2 * Math.pow(mockPh - ideal_ph, 2)));
        let pest_factor = Math.max(0.2, Math.min(1.15, 1.0 - 0.003 * Math.pow(mockPest - opt_pest, 2)));
        let temp_factor = Math.max(0.3, Math.min(1.1, 1.0 - temp_loss));
        let rain_factor = Math.max(0.3, Math.min(1.1, 1.0 - rain_loss));

        return Math.round(Math.max(0.1, base * n_factor * p_factor * k_factor * ph_factor * pest_factor * temp_factor * rain_factor) * 100) / 100;
    };

    const simulatedYields = [
        calculateYieldSim("Wheat"),
        calculateYieldSim("Rice"),
        calculateYieldSim("Maize"),
        calculateYieldSim("Potatoes"),
        calculateYieldSim("Cotton")
    ];

    cropComparisonChart = new Chart(ctxCrop, {
        type: 'bar',
        data: {
            labels: ['Wheat', 'Rice', 'Maize', 'Potatoes', 'Cotton'],
            datasets: [{
                data: simulatedYields,
                backgroundColor: [colors.accent, colors.secondary, colors.warning, '#A855F7', '#EC4899'],
                borderRadius: 6
            }]
        },
        options: {
            ...defaults,
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                ...defaults.scales,
                y: {
                    ...defaults.scales.y,
                    title: { display: true, text: 'Yield (t/ha)', color: colors.text }
                }
            }
        }
    });

    // Chart 2: Rainfall Curve (Line Chart)
    const ctxRain = document.getElementById('chart-rainfall-impact').getContext('2d');
    if (rainfallChart) rainfallChart.destroy();
    
    const rainPoints = [400, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000];
    const cropSelected = document.getElementById('input-crop').value;
    
    const rainYields = rainPoints.map(r => {
        let base = 3.5, ideal_ph = 6.5, opt_n = 90, opt_p = 50, opt_k = 50, opt_pest = 10;
        let temp_loss = 0.01, rain_loss = 0.000002;
        if (cropSelected === "Rice") { base = 4.8; ideal_ph = 6.0; opt_n = 80; opt_p = 40; opt_k = 40; opt_pest = 12; temp_loss = 0.01 * Math.pow(mockTemp - 28.5, 2); rain_loss = 0.000001 * Math.pow(r - 1600, 2); }
        else if (cropSelected === "Wheat") { base = 3.9; ideal_ph = 6.5; opt_n = 100; opt_p = 50; opt_k = 40; opt_pest = 8; temp_loss = 0.015 * Math.pow(mockTemp - 18, 2); rain_loss = 0.0000025 * Math.pow(r - 700, 2); }
        else if (cropSelected === "Maize") { base = 5.8; ideal_ph = 6.2; opt_n = 120; opt_p = 60; opt_k = 50; opt_pest = 10; temp_loss = 0.012 * Math.pow(mockTemp - 24, 2); rain_loss = 0.0000015 * Math.pow(r - 1000, 2); }
        else if (cropSelected === "Potatoes") { base = 21.5; ideal_ph = 5.5; opt_n = 120; opt_p = 80; opt_k = 100; opt_pest = 15; temp_loss = 0.02 * Math.pow(mockTemp - 15, 2); rain_loss = 0.000003 * Math.pow(r - 700, 2); }
        else if (cropSelected === "Cotton") { base = 2.4; ideal_ph = 7.0; opt_n = 90; opt_p = 45; opt_k = 45; opt_pest = 14; temp_loss = 0.01 * Math.pow(mockTemp - 26.5, 2); rain_loss = 0.000002 * Math.pow(r - 800, 2); }

        let n_factor = Math.max(0.4, Math.min(1.2, 1.0 - 0.0005 * Math.pow(mockN - opt_n, 2)));
        let p_factor = Math.max(0.5, Math.min(1.2, 1.0 - 0.001 * Math.pow(mockP - opt_p, 2)));
        let k_factor = Math.max(0.5, Math.min(1.2, 1.0 - 0.001 * Math.pow(mockK - opt_k, 2)));
        let ph_factor = Math.max(0.3, Math.min(1.1, 1.0 - 0.2 * Math.pow(mockPh - ideal_ph, 2)));
        let pest_factor = Math.max(0.2, Math.min(1.15, 1.0 - 0.003 * Math.pow(mockPest - opt_pest, 2)));
        let temp_factor = Math.max(0.3, Math.min(1.1, 1.0 - temp_loss));
        let rain_factor = Math.max(0.3, Math.min(1.1, 1.0 - rain_loss));

        return Math.round(Math.max(0.1, base * n_factor * p_factor * k_factor * ph_factor * pest_factor * temp_factor * rain_factor) * 100) / 100;
    });

    rainfallChart = new Chart(ctxRain, {
        type: 'line',
        data: {
            labels: rainPoints.map(v => v + " mm"),
            datasets: [{
                data: rainYields,
                borderColor: colors.secondary,
                backgroundColor: colors.secondary + '20',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            ...defaults,
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                ...defaults.scales,
                y: {
                    ...defaults.scales.y,
                    title: { display: true, text: 'Yield (t/ha)', color: colors.text }
                }
            }
        }
    });

    // Chart 3: Pesticide Curve (Area Curve)
    const ctxPest = document.getElementById('chart-pesticide-curve').getContext('2d');
    if (pesticideChart) pesticideChart.destroy();
    
    const pestPoints = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 25, 30];
    const pestYields = pestPoints.map(pVal => {
        let base = 3.5, ideal_ph = 6.5, opt_n = 90, opt_p = 50, opt_k = 50, opt_pest = 10;
        let temp_loss = 0.01, rain_loss = 0.000002;
        if (cropSelected === "Rice") { base = 4.8; ideal_ph = 6.0; opt_n = 80; opt_p = 40; opt_k = 40; opt_pest = 12; temp_loss = 0.01 * Math.pow(mockTemp - 28.5, 2); rain_loss = 0.000001 * Math.pow(mockRain - 1600, 2); }
        else if (cropSelected === "Wheat") { base = 3.9; ideal_ph = 6.5; opt_n = 100; opt_p = 50; opt_k = 40; opt_pest = 8; temp_loss = 0.015 * Math.pow(mockTemp - 18, 2); rain_loss = 0.0000025 * Math.pow(mockRain - 700, 2); }
        else if (cropSelected === "Maize") { base = 5.8; ideal_ph = 6.2; opt_n = 120; opt_p = 60; opt_k = 50; opt_pest = 10; temp_loss = 0.012 * Math.pow(mockTemp - 24, 2); rain_loss = 0.0000015 * Math.pow(mockRain - 1000, 2); }
        else if (cropSelected === "Potatoes") { base = 21.5; ideal_ph = 5.5; opt_n = 120; opt_p = 80; opt_k = 100; opt_pest = 15; temp_loss = 0.02 * Math.pow(mockTemp - 15, 2); rain_loss = 0.000003 * Math.pow(mockRain - 700, 2); }
        else if (cropSelected === "Cotton") { base = 2.4; ideal_ph = 7.0; opt_n = 90; opt_p = 45; opt_k = 45; opt_pest = 14; temp_loss = 0.01 * Math.pow(mockTemp - 26.5, 2); rain_loss = 0.000002 * Math.pow(mockRain - 800, 2); }

        let n_factor = Math.max(0.4, Math.min(1.2, 1.0 - 0.0005 * Math.pow(mockN - opt_n, 2)));
        let p_factor = Math.max(0.5, Math.min(1.2, 1.0 - 0.001 * Math.pow(mockP - opt_p, 2)));
        let k_factor = Math.max(0.5, Math.min(1.2, 1.0 - 0.001 * Math.pow(mockK - opt_k, 2)));
        let ph_factor = Math.max(0.3, Math.min(1.1, 1.0 - 0.2 * Math.pow(mockPh - ideal_ph, 2)));
        let pest_factor = Math.max(0.2, Math.min(1.15, 1.0 - 0.003 * Math.pow(pVal - opt_pest, 2)));
        let temp_factor = Math.max(0.3, Math.min(1.1, 1.0 - temp_loss));
        let rain_factor = Math.max(0.3, Math.min(1.1, 1.0 - rain_loss));

        return Math.round(Math.max(0.1, base * n_factor * p_factor * k_factor * ph_factor * pest_factor * temp_factor * rain_factor) * 100) / 100;
    });

    pesticideChart = new Chart(ctxPest, {
        type: 'line',
        data: {
            labels: pestPoints.map(p => p + " kg/ha"),
            datasets: [{
                data: pestYields,
                borderColor: colors.accent,
                backgroundColor: colors.accent + '20',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            ...defaults,
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                ...defaults.scales,
                y: {
                    ...defaults.scales.y,
                    title: { display: true, text: 'Yield (t/ha)', color: colors.text }
                }
            }
        }
    });
}
