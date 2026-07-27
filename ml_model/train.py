import os
import pickle
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import mean_squared_error, r2_score

# 1. Generate Synthetic Agricultural Dataset
def generate_synthetic_data(num_samples=5000):
    np.random.seed(42)
    crops = ["Rice", "Wheat", "Maize", "Potatoes", "Cotton"]
    
    data = []
    for _ in range(num_samples):
        crop = np.random.choice(crops)
        
        # Base environmental parameters based on crop type
        if crop == "Rice":
            temp = np.random.uniform(22.0, 35.0)
            rainfall = np.random.uniform(1000.0, 2200.0)
            humidity = np.random.uniform(70.0, 95.0)
            ideal_ph = 6.0
            base_yield = 4.5  # tons per hectare
            opt_n, opt_p, opt_k = 80.0, 40.0, 40.0
            opt_pesticide = 12.0 # kg/ha
        elif crop == "Wheat":
            temp = np.random.uniform(12.0, 24.0)
            rainfall = np.random.uniform(400.0, 1000.0)
            humidity = np.random.uniform(50.0, 75.0)
            ideal_ph = 6.5
            base_yield = 3.8
            opt_n, opt_p, opt_k = 100.0, 50.0, 40.0
            opt_pesticide = 8.0
        elif crop == "Maize":
            temp = np.random.uniform(18.0, 30.0)
            rainfall = np.random.uniform(600.0, 1400.0)
            humidity = np.random.uniform(60.0, 85.0)
            ideal_ph = 6.2
            base_yield = 5.5
            opt_n, opt_p, opt_k = 120.0, 60.0, 50.0
            opt_pesticide = 10.0
        elif crop == "Potatoes":
            temp = np.random.uniform(10.0, 20.0)
            rainfall = np.random.uniform(500.0, 900.0)
            humidity = np.random.uniform(60.0, 80.0)
            ideal_ph = 5.5
            base_yield = 20.0  # Potatoes yield higher weight
            opt_n, opt_p, opt_k = 120.0, 80.0, 100.0
            opt_pesticide = 15.0
        else:  # Cotton
            temp = np.random.uniform(20.0, 33.0)
            rainfall = np.random.uniform(500.0, 1100.0)
            humidity = np.random.uniform(55.0, 80.0)
            ideal_ph = 7.0
            base_yield = 2.2
            opt_n, opt_p, opt_k = 90.0, 45.0, 45.0
            opt_pesticide = 14.0

        # Generate soil parameters (with variance)
        n = np.random.normal(opt_n, 15.0)
        p = np.random.normal(opt_p, 10.0)
        k = np.random.normal(opt_k, 10.0)
        ph = np.random.normal(ideal_ph, 0.6)
        
        # Generate pesticide usage (kg/ha)
        pesticide = np.random.exponential(opt_pesticide)
        
        # Ensure values stay positive and within boundaries
        n = max(10.0, n)
        p = max(5.0, p)
        k = max(5.0, k)
        ph = max(4.0, min(9.0, ph))
        pesticide = max(0.0, pesticide)
        
        # Calculate yield factors
        # 1. Soil nutrient factor (diminishing return for excess)
        n_factor = 1.0 - 0.0005 * (n - opt_n)**2
        p_factor = 1.0 - 0.001 * (p - opt_p)**2
        k_factor = 1.0 - 0.001 * (k - opt_k)**2
        
        # 2. pH factor (quadratic loss away from ideal)
        ph_factor = 1.0 - 0.2 * (ph - ideal_ph)**2
        
        # 3. Pesticide factor (bell curve: too little -> pests, too much -> chemical burn)
        pest_factor = 1.0 - 0.003 * (pesticide - opt_pesticide)**2
        
        # 4. Temperature and Rainfall factor
        # Simple parabolic drop outside ideal range
        if crop == "Rice":
            temp_factor = 1.0 - 0.01 * (temp - 28.5)**2
            rain_factor = 1.0 - 0.000001 * (rainfall - 1600.0)**2
        elif crop == "Wheat":
            temp_factor = 1.0 - 0.015 * (temp - 18.0)**2
            rain_factor = 1.0 - 0.0000025 * (rainfall - 700.0)**2
        elif crop == "Maize":
            temp_factor = 1.0 - 0.012 * (temp - 24.0)**2
            rain_factor = 1.0 - 0.0000015 * (rainfall - 1000.0)**2
        elif crop == "Potatoes":
            temp_factor = 1.0 - 0.02 * (temp - 15.0)**2
            rain_factor = 1.0 - 0.000003 * (rainfall - 700.0)**2
        else: # Cotton
            temp_factor = 1.0 - 0.01 * (temp - 26.5)**2
            rain_factor = 1.0 - 0.000002 * (rainfall - 800.0)**2
            
        # Bound factors to be reasonable
        n_factor = max(0.4, min(1.2, n_factor))
        p_factor = max(0.5, min(1.2, p_factor))
        k_factor = max(0.5, min(1.2, k_factor))
        ph_factor = max(0.3, min(1.1, ph_factor))
        pest_factor = max(0.2, min(1.15, pest_factor))
        temp_factor = max(0.3, min(1.1, temp_factor))
        rain_factor = max(0.3, min(1.1, rain_factor))
        
        # Calculate final yield with random noise
        noise = np.random.normal(0.0, 0.05 * base_yield)
        predicted = base_yield * n_factor * p_factor * k_factor * ph_factor * pest_factor * temp_factor * rain_factor + noise
        predicted = max(0.1, predicted)
        
        data.append([crop, round(temp, 2), round(rainfall, 2), round(humidity, 2), round(ph, 2), round(n, 2), round(p, 2), round(k, 2), round(pesticide, 2), round(predicted, 2)])
        
    columns = ["Crop", "Temperature", "Rainfall", "Humidity", "Soil_pH", "N", "P", "K", "Pesticides", "Yield"]
    df = pd.DataFrame(data, columns=columns)
    return df

def main():
    print("Generating synthetic agricultural dataset...")
    df = generate_synthetic_data(5000)
    
    # Save a copy of sample data for users to inspect
    os.makedirs("ml_model", exist_ok=True)
    df.to_csv("ml_model/sample_data.csv", index=False)
    print("Sample dataset saved to 'ml_model/sample_data.csv'")
    
    # Encode Categorical features (Crop type)
    print("Encoding crop categories...")
    le = LabelEncoder()
    df["Crop_Encoded"] = le.fit_transform(df["Crop"])
    
    # Features and Target
    X = df[["Crop_Encoded", "Temperature", "Rainfall", "Humidity", "Soil_pH", "N", "P", "K", "Pesticides"]]
    y = df["Yield"]
    
    # Train-test split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Train Model
    print("Training Random Forest Regressor model...")
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    
    # Evaluate Model
    y_pred = model.predict(X_test)
    mse = mean_squared_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    print(f"Model Evaluation Details:")
    print(f"  - Mean Squared Error (MSE): {mse:.4f}")
    print(f"  - R-squared (R2) Score: {r2:.4f}")
    
    # Save model and encoder
    model_data = {
        "model": model,
        "label_encoder": le,
        "features": list(X.columns)
    }
    
    with open("ml_model/crop_yield_model.pkl", "wb") as f:
        pickle.dump(model_data, f)
    print("Model and Label Encoder successfully saved to 'ml_model/crop_yield_model.pkl'")

if __name__ == "__main__":
    main()
