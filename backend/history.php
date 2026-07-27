<?php
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$userId = isset($_GET['user_id']) ? intval($_GET['user_id']) : 1;

if ($method === 'GET') {
    try {
        // Query to get predictions, joining with land info if available
        $query = "
            SELECT p.*, l.name as land_name, l.location as land_location 
            FROM predictions p 
            LEFT JOIN lands l ON p.land_id = l.id 
            WHERE p.user_id = :user_id 
            ORDER BY p.prediction_date DESC
        ";
        
        $stmt = $pdo->prepare($query);
        $stmt->execute([':user_id' => $userId]);
        $history = $stmt->fetchAll();
        
        echo json_encode($history);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to retrieve history: " . $e->getMessage()]);
    }
} elseif ($method === 'DELETE') {
    // Delete single or all history
    $input = json_decode(file_get_contents('php://input'), true);
    $predictionId = isset($input['prediction_id']) ? intval($input['prediction_id']) : null;
    
    try {
        if ($predictionId) {
            $stmt = $pdo->prepare("DELETE FROM predictions WHERE id = :id AND user_id = :user_id");
            $stmt->execute([':id' => $predictionId, ':user_id' => $userId]);
            echo json_encode(["message" => "Record deleted successfully."]);
        } else {
            $stmt = $pdo->prepare("DELETE FROM predictions WHERE user_id = :user_id");
            $stmt->execute([':user_id' => $userId]);
            echo json_encode(["message" => "All records cleared successfully."]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to delete record: " . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed."]);
}
?>
