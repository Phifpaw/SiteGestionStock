<?php
// =====================================================
// api/login.php
// Vérifie les identifiants de l'utilisateur.
// Reçoit : { email, password, role }
// Renvoie : { success, user } ou { success: false, message }
// =====================================================

require __DIR__ . '/config.php'; // Connexion BDD + header JSON

// Lit les données envoyées par le formulaire de connexion
$input    = getJsonInput();
$email    = trim($input['email']    ?? '');
$password = trim($input['password'] ?? '');
$role     = trim($input['role']     ?? '');

// Vérifie que les champs ne sont pas vides et que le rôle est valide
if ($email === '' || $password === '' || !in_array($role, ['client', 'fournisseur'], true)) {
    echo json_encode(['success' => false, 'message' => 'Données manquantes.']);
    exit;
}

try {
    // Choisit la bonne table selon le rôle (clients ou fournisseurs)
    $table = ($role === 'fournisseur') ? 'fournisseurs' : 'clients';
    $sql   = "SELECT id, nom, email FROM {$table} WHERE email = :email AND mot_de_passe = :pwd";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([':email' => $email, ':pwd' => $password]); // ⚠️ Mot de passe en clair (projet démo)

    $user = $stmt->fetch();

    if (!$user) {
        // Aucun utilisateur trouvé avec ces identifiants
        echo json_encode(['success' => false, 'message' => 'Identifiants incorrects.']);
        exit;
    }

    // Connexion réussie : renvoie les infos de l'utilisateur
    echo json_encode([
        'success' => true,
        'user' => [
            'id'    => (int) $user['id'],
            'nom'   => $user['nom'],
            'email' => $user['email'],
            'role'  => $role,
        ]
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Erreur SQL', 'error' => $e->getMessage()]);
}
