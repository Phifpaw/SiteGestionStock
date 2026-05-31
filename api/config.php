<?php
// =====================================================
// api/config.php
// Fichier inclus par tous les autres fichiers API.
// Il fait deux choses :
//   1. Connecter à la base de données MySQL (PDO)
//   2. Fournir une fonction pour lire le JSON envoyé par fetch()
// =====================================================

// Paramètres de connexion à la base de données
$db_host = 'localhost';
$db_name = 'gestion de stockage';  // Nom de la base à adapter
$db_user = 'root';
$db_pass = '';                     // Mot de passe MySQL

// Toutes les réponses de l'API sont en JSON
header('Content-Type: application/json; charset=utf-8');

// Connexion à MySQL via PDO (avec gestion d'erreur)
try {
    $pdo = new PDO(
        "mysql:host={$db_host};dbname={$db_name};charset=utf8mb4",
        $db_user,
        $db_pass,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,   // Lance une exception en cas d'erreur SQL
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,          // Retourne des tableaux associatifs
        ]
    );
} catch (PDOException $e) {
    // Si la connexion échoue, on répond avec une erreur JSON et on arrête
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Erreur base de données', 'error' => $e->getMessage()]);
    exit;
}

// Lit le corps de la requête HTTP et le décode depuis JSON
// Utilisé car fetch() envoie du JSON dans le body (pas des paramètres POST classiques)
function getJsonInput() {
    $raw  = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}
