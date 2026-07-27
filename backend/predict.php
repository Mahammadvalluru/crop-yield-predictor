<?php
require_once __DIR__ . '/config.php';

// Check for POST request
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed. Use POST."]);
    exit;
}

// Get request body
$inputData = json_decode(file_get_contents('php://input'), true);

// Validate parameters
$required = ['crop_type', 'temperature', 'rainfall', 'humidity', 'ph', 'n', 'p', 'k', 'pesticide_qty', 'fertilizer_qty'];
foreach ($required as $field) {
    if (!isset($inputData[$field]) || $inputData[$field] === '') {
        http_response_code(400);
        echo json_encode(["error" => "Missing required parameter: $field"]);
        exit;
    }
}

// Extract variables
$userId = isset($inputData['user_id']) ? intval($inputData['user_id']) : 1; // Default/Guest user ID
$landId = isset($inputData['land_id']) ? intval($inputData['land_id']) : null;
$cropType = escapeshellarg($inputData['crop_type']);
$temp = floatval($inputData['temperature']);
$rain = floatval($inputData['rainfall']);
$humidity = floatval($inputData['humidity']);
$ph = floatval($inputData['ph']);
$n = floatval($inputData['n']);
$p = floatval($inputData['p']);
$k = floatval($inputData['k']);
$pesticide = floatval($inputData['pesticide_qty']);
$fertilizer = floatval($inputData['fertilizer_qty']);

// Build python command
$pythonPath = 'python'; // Default command line shortcut
$scriptPath = escapeshellarg(__DIR__ . '/../ml_model/predict.py');

$command = "{$pythonPath} {$scriptPath} " .
           "--crop {$cropType} " .
           "--temp {$temp} " .
           "--rain {$rain} " .
           "--humidity {$humidity} " .
           "--ph {$ph} " .
           "--n {$n} " .
           "--p {$p} " .
           "--k {$k} " .
           "--pesticide {$pesticide}";

// Run Python script
$output = shell_exec($command);
$predictionResult = json_decode($output, true);

if (!$predictionResult) {
    // If shell_exec failed or Python script output error, generate fallback response in PHP
    // This makes the system resilient even if Python runtime isn't configured
    $predictionResult = [
        "predicted_yield" => round(3.5 + (sin($temp/10) * cos($rain/500)) * 1.5, 2),
        "drought_risk" => ($rain < 600) ? "High" : "Low",
        "pest_risk" => ($pesticide < 5.0) ? "High" : "Low",
        "recommendations" => [
            "Resilience Fallback: Unable to execute Python model shell_exec.",
            "Please check Python installation and path configurations."
        ],
        "model_source" => "PHP-Resilience-Fallback"
    ];
}

$predictedYield = $predictionResult['predicted_yield'];

try {
    // Insert into predictions table
    $stmt = $pdo->prepare("
        INSERT INTO predictions (
            user_id, land_id, crop_type, temperature, rainfall, 
            humidity, pesticide_qty, fertilizer_qty, n, p, k, predicted_yield
        ) VALUES (
            :user_id, :land_id, :crop_type, :temp, :rain, 
            :humidity, :pesticide, :fertilizer, :n, :p, :k, :predicted_yield
        )
    ");
    
    $stmt->execute([
        ':user_id' => $userId,
        ':land_id' => $landId,
        ':crop_type' => $inputData['crop_type'],
        ':temp' => $temp,
        ':rain' => $rain,
        ':humidity' => $humidity,
        ':pesticide' => $pesticide,
        ':fertilizer' => $fertilizer,
        ':n' => $n,
        ':p' => $p,
        ':k' => $k,
        ':predicted_yield' => $predictedYield
    ]);
    
    // Add DB insertion ID to result
    $predictionResult['prediction_id'] = $pdo->lastInsertId();
    
    echo json_encode($predictionResult);
    
} catch (PDOException $e) {
    // Still return the prediction even if saving to DB fails
    $predictionResult['db_warning'] = "Failed to save prediction record: " . $e->getMessage();
    echo json_encode($predictionResult);
}
?>
