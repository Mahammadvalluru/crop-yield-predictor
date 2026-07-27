<?php
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$userId = isset($_GET['user_id']) ? intval($_GET['user_id']) : 1;

if ($method === 'GET') {
    try {
        $stmt = $pdo->prepare("SELECT * FROM lands WHERE user_id = :user_id ORDER BY created_at DESC");
        $stmt->execute([':user_id' => $userId]);
        $lands = $stmt->fetchAll();
        echo json_encode($lands);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to fetch lands: " . $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validation
    $required = ['name', 'location', 'soil_type', 'soil_ph', 'nitrogen', 'phosphorus', 'potassium', 'area'];
    foreach ($required as $field) {
        if (!isset($input[$field]) || $input[$field] === '') {
            http_response_code(400);
            echo json_encode(["error" => "Missing field: $field"]);
            exit;
        }
    }
    
    try {
        $stmt = $pdo->prepare("
            INSERT INTO lands (
                user_id, name, location, soil_type, soil_ph, 
                nitrogen, phosphorus, potassium, area
            ) VALUES (
                :user_id, :name, :location, :soil_type, :soil_ph, 
                :nitrogen, :phosphorus, :potassium, :area
            )
        ");
        
        $stmt->execute([
            ':user_id' => $userId,
            ':name' => $input['name'],
            ':location' => $input['location'],
            ':soil_type' => $input['soil_type'],
            ':soil_ph' => floatval($input['soil_ph']),
            ':nitrogen' => floatval($input['nitrogen']),
            ':phosphorus' => floatval($input['phosphorus']),
            ':potassium' => floatval($input['potassium']),
            ':area' => floatval($input['area'])
        ]);
        
        $newId = $pdo->lastInsertId();
        
        // Fetch new record to return
        $getStmt = $pdo->prepare("SELECT * FROM lands WHERE id = :id");
        $getStmt->execute([':id' => $newId]);
        $newLand = $getStmt->fetch();
        
        echo json_encode($newLand);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to save land: " . $e->getMessage()]);
    }
} elseif ($method === 'DELETE') {
    $input = json_decode(file_get_contents('php://input'), true);
    $landId = isset($input['land_id']) ? intval($input['land_id']) : null;
    
    if (!$landId) {
        http_response_code(400);
        echo json_encode(["error" => "Missing land_id"]);
        exit;
    }
    
    try {
        $stmt = $pdo->prepare("DELETE FROM lands WHERE id = :id AND user_id = :user_id");
        $stmt->execute([':id' => $landId, ':user_id' => $userId]);
        echo json_encode(["message" => "Land deleted successfully."]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to delete land: " . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed."]);
}
?>
