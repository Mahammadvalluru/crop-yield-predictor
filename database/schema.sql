-- Crop Yield Predictor Database Schema
-- Compatible with MySQL and SQLite

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Lands Table (Parcel characteristics including soil N-P-K and pH)
CREATE TABLE IF NOT EXISTS lands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(100) NOT NULL,
    soil_type VARCHAR(50) NOT NULL, -- Clay, Sandy, Loamy, Silt, Peaty
    soil_ph DECIMAL(3,2) NOT NULL,   -- e.g., 6.5
    nitrogen DECIMAL(5,2) NOT NULL,  -- mg/kg
    phosphorus DECIMAL(5,2) NOT NULL,-- mg/kg
    potassium DECIMAL(5,2) NOT NULL, -- mg/kg
    area DECIMAL(10,2) NOT NULL,     -- in Hectares
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Predictions Table (Inputs & Forecast outputs)
CREATE TABLE IF NOT EXISTS predictions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    land_id INTEGER DEFAULT NULL,    -- Can be NULL if predicting ad-hoc without saving land
    crop_type VARCHAR(50) NOT NULL,  -- Maize, Rice, Wheat, Potatoes, etc.
    temperature DECIMAL(5,2) NOT NULL, -- Average seasonal temp in °C
    rainfall DECIMAL(7,2) NOT NULL,    -- Annual seasonal rainfall in mm
    humidity DECIMAL(5,2) NOT NULL,    -- Average humidity in %
    pesticide_qty DECIMAL(10,2) NOT NULL, -- Pesticide usage in kg/ha
    fertilizer_qty DECIMAL(10,2) NOT NULL, -- Fertilizer usage in kg/ha
    n DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    p DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    k DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    predicted_yield DECIMAL(10,2) NOT NULL, -- Forecasted yield in Tons/Hectare
    prediction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (land_id) REFERENCES lands(id) ON DELETE SET NULL
);

-- Indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_predictions_user ON predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_lands_user ON lands(user_id);
