import os
import sys
import json
import pickle
import argparse
import numpy as np

def mathematical_fallback(crop, temp, rain, humidity, ph, n, p, k, pesticide):
    """Fallback prediction logic when model pickle is not trained yet."""
    # Approximate realistic yield calculations matching train.py logic
    crops = ["Rice", "Wheat", "Maize", "Potatoes", "Cotton"]
    if crop not in crops:
        crop = "Wheat"
        
    if crop == "Rice":
        base, ideal_ph, opt_n, opt_p, opt_k, opt_pest = 4.5, 6.0, 80.0, 40.0, 40.0, 12.0
        temp_diff, rain_diff = temp - 28.5, rain - 1600.0
        temp_loss = 0.01 * temp_diff**2
        rain_loss = 0.000001 * rain_diff**2
    elif crop == "Wheat":
        base, ideal_ph, opt_n, opt_p, opt_k, opt_pest = 3.8, 6.5, 100.0, 50.0, 40.0, 8.0
        temp_diff, rain_diff = temp - 18.0, rain - 700.0
        temp_loss = 0.015 * temp_diff**2
        rain_loss = 0.0000025 * rain_diff**2
    elif crop == "Maize":
        base, ideal_ph, opt_n, opt_p, opt_k, opt_pest = 5.5, 6.2, 120.0, 60.0, 50.0, 10.0
        temp_diff, rain_diff = temp - 24.0, rain - 1000.0
        temp_loss = 0.012 * temp_diff**2
        rain_loss = 0.0000015 * rain_diff**2
    elif crop == "Potatoes":
        base, ideal_ph, opt_n, opt_p, opt_k, opt_pest = 20.0, 5.5, 120.0, 80.0, 100.0, 15.0
        temp_diff, rain_diff = temp - 15.0, rain - 700.0
        temp_loss = 0.02 * temp_diff**2
        rain_loss = 0.000003 * rain_diff**2
    else: # Cotton
        base, ideal_ph, opt_n, opt_p, opt_k, opt_pest = 2.2, 7.0, 90.0, 45.0, 45.0, 14.0
        temp_diff, rain_diff = temp - 26.5, rain - 800.0
        temp_loss = 0.01 * temp_diff**2
        rain_loss = 0.000002 * rain_diff**2

    # Calculate modifiers
    n_factor = max(0.4, min(1.2, 1.0 - 0.0005 * (n - opt_n)**2))
    p_factor = max(0.5, min(1.2, 1.0 - 0.001 * (p - opt_p)**2))
    k_factor = max(0.5, min(1.2, 1.0 - 0.001 * (k - opt_k)**2))
    ph_factor = max(0.3, min(1.1, 1.0 - 0.2 * (ph - ideal_ph)**2))
    pest_factor = max(0.2, min(1.15, 1.0 - 0.003 * (pesticide - opt_pest)**2))
    temp_factor = max(0.3, min(1.1, 1.0 - temp_loss))
    rain_factor = max(0.3, min(1.1, 1.0 - rain_loss))
    
    predicted_yield = base * n_factor * p_factor * k_factor * ph_factor * pest_factor * temp_factor * rain_factor
    predicted_yield = round(max(0.1, predicted_yield), 2)
    
    return predicted_yield

def main():
    parser = argparse.ArgumentParser(description="Crop Yield Predictor ML inference script")
    parser.add_argument("--crop", type=str, required=True, help="Type of crop (Rice, Wheat, Maize, Potatoes, Cotton)")
    parser.add_argument("--temp", type=float, required=True, help="Average temperature in °C")
    parser.add_argument("--rain", type=float, required=True, help="Annual rainfall in mm")
    parser.add_argument("--humidity", type=float, required=True, help="Relative humidity percentage")
    parser.add_argument("--ph", type=float, required=True, help="Soil pH level")
    parser.add_argument("--n", type=float, required=True, help="Soil Nitrogen level (mg/kg)")
    parser.add_argument("--p", type=float, required=True, help="Soil Phosphorus level (mg/kg)")
    parser.add_argument("--k", type=float, required=True, help="Soil Potassium level (mg/kg)")
    parser.add_argument("--pesticide", type=float, required=True, help="Pesticide usage (kg/ha)")
    
    args = parser.parse_args()
    
    model_path = os.path.join(os.path.dirname(__file__), "crop_yield_model.pkl")
    
    if os.path.exists(model_path):
        try:
            with open(model_path, "rb") as f:
                model_data = pickle.load(f)
                
            model = model_data["model"]
            le = model_data["label_encoder"]
            
            # Encode incoming crop category
            # If crop is unknown to encoder, assign a default or raise warning
            try:
                crop_encoded = le.transform([args.crop])[0]
            except ValueError:
                # If not trained, fallback to nearest or most frequent
                crop_encoded = 0
                
            # Form feature vector in correct order matching train.py
            # Features: Crop_Encoded, Temperature, Rainfall, Humidity, Soil_pH, N, P, K, Pesticides
            feature_vector = np.array([[
                crop_encoded, args.temp, args.rain, args.humidity, 
                args.ph, args.n, args.p, args.k, args.pesticide
            ]])
            
            predicted_yield = model.predict(feature_vector)[0]
            predicted_yield = round(max(0.1, float(predicted_yield)), 2)
            source = "RandomForestModel"
            
        except Exception as e:
            # If load fails, fall back to calculation
            predicted_yield = mathematical_fallback(
                args.crop, args.temp, args.rain, args.humidity, 
                args.ph, args.n, args.p, args.k, args.pesticide
            )
            source = f"MathematicalFallback(Error: {str(e)})"
    else:
        # Pickle model doesn't exist, calculate mathematically
        predicted_yield = mathematical_fallback(
            args.crop, args.temp, args.rain, args.humidity, 
            args.ph, args.n, args.p, args.k, args.pesticide
        )
        source = "MathematicalFallback(No Model Pickle Found)"
        
    # Analyze Risk & Recommendations
    drought_risk = "Low"
    if args.rain < 500:
        drought_risk = "High"
    elif args.rain < 800:
        drought_risk = "Medium"
        
    pest_risk = "Low"
    if args.pesticide < 3.0:
        pest_risk = "High"
    elif args.pesticide < 6.0:
        pest_risk = "Medium"
        
    # Generate simple advice
    advice = []
    if args.ph < 5.5:
        advice.append("Soil is highly acidic. Apply agricultural lime (calcium carbonate) to raise pH.")
    elif args.ph > 7.8:
        advice.append("Soil is alkaline. Apply sulfur or organic matter to lower pH.")
        
    if args.n < 60:
        advice.append("Nitrogen level is low. Add nitrogen-rich organic compost or urea fertilizer.")
    if args.p < 30:
        advice.append("Phosphorus level is low. Apply bone meal or superphosphate fertilizer.")
    if args.k < 30:
        advice.append("Potassium level is low. Add potash or kelp meal.")
        
    if args.pesticide > 25:
        advice.append("Pesticide concentration is excessively high, risking chemical burn and soil toxicity.")
    elif args.pesticide < 4:
        advice.append("Pesticide dosage is minimal. Consider implementing Integrated Pest Management (IPM).")
        
    if not advice:
        advice.append("Soil nutrients and inputs are in optimal balance for the selected crop.")
        
    # JSON stdout output
    output = {
        "predicted_yield": predicted_yield,
        "drought_risk": drought_risk,
        "pest_risk": pest_risk,
        "recommendations": advice,
        "model_source": source
    }
    
    print(json.dumps(output))

if __name__ == "__main__":
    main()
