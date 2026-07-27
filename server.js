const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8000;

// Enable CORS and JSON body parsing
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'frontend')));

// --- IN-MEMORY SIMULATION DATABASE ---
let lands = [
  {
    id: 1,
    user_id: 1,
    name: "Valley View Field",
    location: "California, US",
    soil_type: "Loamy",
    soil_ph: 6.5,
    nitrogen: 95.0,
    phosphorus: 45.0,
    potassium: 55.0,
    area: 12.5,
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 2,
    user_id: 1,
    name: "Eastern Clay Acre",
    location: "Punjab, India",
    soil_type: "Clay",
    soil_ph: 7.2,
    nitrogen: 70.0,
    phosphorus: 35.0,
    potassium: 40.0,
    area: 8.2,
    created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  }
];

let predictions = [
  {
    id: 101,
    user_id: 1,
    land_id: 1,
    land_name: "Valley View Field",
    crop_type: "Wheat",
    temperature: 17.5,
    rainfall: 680,
    humidity: 62.0,
    pesticide_qty: 8.5,
    fertilizer_qty: 120,
    n: 95.0,
    p: 45.0,
    k: 55.0,
    predicted_yield: 4.12,
    prediction_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 102,
    user_id: 1,
    land_id: 2,
    land_name: "Eastern Clay Acre",
    crop_type: "Rice",
    temperature: 29.0,
    rainfall: 1450,
    humidity: 82.0,
    pesticide_qty: 11.2,
    fertilizer_qty: 90,
    n: 70.0,
    p: 35.0,
    k: 40.0,
    predicted_yield: 4.85,
    prediction_date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// --- HELPER YIELD PREDICTION ENGINE (Equivalent to ML model fallback) ---
function simulatePrediction(crop, temp, rain, humidity, ph, n, p, k, pesticide) {
  let base = 3.5, ideal_ph = 6.5, opt_n = 90, opt_p = 50, opt_k = 50, opt_pest = 10;
  let temp_loss = 0.01, rain_loss = 0.000002;
  
  if (crop === "Rice") {
    base = 4.8; ideal_ph = 6.0; opt_n = 80; opt_p = 40; opt_k = 40; opt_pest = 12;
    temp_loss = 0.01 * Math.pow(temp - 28.5, 2);
    rain_loss = 0.000001 * Math.pow(rain - 1600, 2);
  } else if (crop === "Wheat") {
    base = 3.9; ideal_ph = 6.5; opt_n = 100; opt_p = 50; opt_k = 40; opt_pest = 8;
    temp_loss = 0.015 * Math.pow(temp - 18.0, 2);
    rain_loss = 0.0000025 * Math.pow(rain - 700, 2);
  } else if (crop === "Maize") {
    base = 5.8; ideal_ph = 6.2; opt_n = 120; opt_p = 60; opt_k = 50; opt_pest = 10;
    temp_loss = 0.012 * Math.pow(temp - 24.0, 2);
    rain_loss = 0.0000015 * Math.pow(rain - 1000, 2);
  } else if (crop === "Potatoes") {
    base = 21.5; ideal_ph = 5.5; opt_n = 120; opt_p = 80; opt_k = 100; opt_pest = 15;
    temp_loss = 0.02 * Math.pow(temp - 15.0, 2);
    rain_loss = 0.000003 * Math.pow(rain - 700, 2);
  } else if (crop === "Cotton") {
    base = 2.4; ideal_ph = 7.0; opt_n = 90; opt_p = 45; opt_k = 45; opt_pest = 14;
    temp_loss = 0.01 * Math.pow(temp - 26.5, 2);
    rain_loss = 0.000002 * Math.pow(rain - 800, 2);
  }

  // Multipliers
  let n_factor = Math.max(0.4, Math.min(1.2, 1.0 - 0.0005 * Math.pow(n - opt_n, 2)));
  let p_factor = Math.max(0.5, Math.min(1.2, 1.0 - 0.001 * Math.pow(p - opt_p, 2)));
  let k_factor = Math.max(0.5, Math.min(1.2, 1.0 - 0.001 * Math.pow(k - opt_k, 2)));
  let ph_factor = Math.max(0.3, Math.min(1.1, 1.0 - 0.2 * Math.pow(ph - ideal_ph, 2)));
  let pest_factor = Math.max(0.2, Math.min(1.15, 1.0 - 0.003 * Math.pow(pesticide - opt_pest, 2)));
  let temp_factor = Math.max(0.3, Math.min(1.1, 1.0 - temp_loss));
  let rain_factor = Math.max(0.3, Math.min(1.1, 1.0 - rain_loss));

  let yieldVal = base * n_factor * p_factor * k_factor * ph_factor * pest_factor * temp_factor * rain_factor;
  yieldVal = Math.round(Math.max(0.1, yieldVal) * 100) / 100;

  // Risks
  let drought_risk = rain < 500 ? "High" : (rain < 800 ? "Medium" : "Low");
  let pest_risk = pesticide < 3.0 ? "High" : (pesticide < 6.0 ? "Medium" : "Low");

  // Advice
  let advice = [];
  if (ph < 5.5) advice.push("Soil is highly acidic. Apply agricultural lime (calcium carbonate) to raise pH.");
  else if (ph > 7.8) advice.push("Soil is alkaline. Apply sulfur or organic matter to lower pH.");

  if (n < 60) advice.push("Nitrogen level is low. Add nitrogen-rich organic compost or urea fertilizer.");
  if (p < 30) advice.push("Phosphorus level is low. Apply bone meal or superphosphate fertilizer.");
  if (k < 30) advice.push("Potassium level is low. Add potash or kelp meal.");

  if (pesticide > 25) advice.push("Pesticide concentration is excessively high, risking chemical burn and soil toxicity.");
  else if (pesticide < 4) advice.push("Pesticide dosage is minimal. Consider implementing Integrated Pest Management (IPM).");

  if (advice.length === 0) advice.push("Soil nutrients and inputs are in optimal balance for the selected crop.");

  return {
    predicted_yield: yieldVal,
    drought_risk,
    pest_risk,
    recommendations: advice,
    model_source: "NodeJS-Simulator-Engine"
  };
}

// --- MOCK API ROUTING (Mimics PHP backend structure) ---

// 1. Lands API
app.get('/backend/lands.php', (req, res) => {
  res.json(lands);
});

app.post('/backend/lands.php', (req, res) => {
  const { name, location, soil_type, soil_ph, nitrogen, phosphorus, potassium, area } = req.body;
  if (!name || !location || !soil_type || !soil_ph || !nitrogen || !phosphorus || !potassium || !area) {
    return res.status(400).json({ error: "Missing required fields for land" });
  }

  const newLand = {
    id: lands.length + 1,
    user_id: 1,
    name,
    location,
    soil_type,
    soil_ph: parseFloat(soil_ph),
    nitrogen: parseFloat(nitrogen),
    phosphorus: parseFloat(phosphorus),
    potassium: parseFloat(potassium),
    area: parseFloat(area),
    created_at: new Date().toISOString()
  };

  lands.unshift(newLand); // add to top
  res.status(201).json(newLand);
});

app.delete('/backend/lands.php', (req, res) => {
  const { land_id } = req.body;
  if (!land_id) return res.status(400).json({ error: "Missing land_id" });
  lands = lands.filter(l => l.id !== parseInt(land_id));
  res.json({ message: "Land deleted successfully." });
});

// 2. Predict API
app.post('/backend/predict.php', (req, res) => {
  const { crop_type, temperature, rainfall, humidity, ph, n, p, k, pesticide_qty, fertilizer_qty, land_id } = req.body;
  
  if (!crop_type || temperature === undefined || rainfall === undefined || humidity === undefined || ph === undefined || n === undefined || p === undefined || k === undefined || pesticide_qty === undefined || fertilizer_qty === undefined) {
    return res.status(400).json({ error: "Missing required simulation fields" });
  }

  const simulationResult = simulatePrediction(
    crop_type,
    parseFloat(temperature),
    parseFloat(rainfall),
    parseFloat(humidity),
    parseFloat(ph),
    parseFloat(n),
    parseFloat(p),
    parseFloat(k),
    parseFloat(pesticide_qty)
  );

  let land_name = "Ad-hoc Plot";
  if (land_id) {
    const matchedLand = lands.find(l => l.id === parseInt(land_id));
    if (matchedLand) land_name = matchedLand.name;
  }

  const newPrediction = {
    id: predictions.length + 1,
    user_id: 1,
    land_id: land_id ? parseInt(land_id) : null,
    land_name,
    crop_type,
    temperature: parseFloat(temperature),
    rainfall: parseFloat(rainfall),
    humidity: parseFloat(humidity),
    pesticide_qty: parseFloat(pesticide_qty),
    fertilizer_qty: parseFloat(fertilizer_qty),
    n: parseFloat(n),
    p: parseFloat(p),
    k: parseFloat(k),
    predicted_yield: simulationResult.predicted_yield,
    prediction_date: new Date().toISOString()
  };

  predictions.unshift(newPrediction);

  res.json({
    ...simulationResult,
    prediction_id: newPrediction.id
  });
});

// 3. History API
app.get('/backend/history.php', (req, res) => {
  res.json(predictions);
});

app.delete('/backend/history.php', (req, res) => {
  const { prediction_id } = req.body;
  if (prediction_id) {
    predictions = predictions.filter(p => p.id !== parseInt(prediction_id));
    res.json({ message: "Record deleted successfully." });
  } else {
    predictions = [];
    res.json({ message: "All records cleared successfully." });
  }
});

// Catch-all route to serve the SPA frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(` CROP YIELD PREDICTOR DEVELOPER SIMULATOR RUNNING`);
  console.log(` Local URL: http://localhost:${PORT}`);
  console.log(` Webapp assets hosted from: ${path.join(__dirname, 'frontend')}`);
  console.log(`================================================================`);
});
