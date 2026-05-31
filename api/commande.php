<?php
// =====================================================
// api/commande.php
// Valide une commande client.
//
// Reçoit : { lignes: [{ id_produit, qty }, ...] }
// Fait :
//   1. Vérifie que chaque produit a assez de stock
//   2. Décrémente le stock de chaque produit
//   3. Renvoie la liste des produits mise à jour
//
// Utilise une TRANSACTION pour garantir que soit tout
// réussit, soit rien n'est modifié (cohérence des données).
// =====================================================

require __DIR__ . '/config.php'; // Connexion BDD + header JSON

// On n'accepte que les requêtes POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée.']);
    exit;
}

$input  = getJsonInput();
$lignes = $input['lignes'] ?? [];

// Vérifie qu'il y a au moins une ligne dans la commande
if (!is_array($lignes) || count($lignes) === 0) {
    echo json_encode(['success' => false, 'message' => 'Aucune ligne de commande.']);
    exit;
}

try {
    $pdo->beginTransaction(); // Démarre la transaction : tout ou rien

    // ── Étape 1 : vérifie les stocks AVANT de modifier quoi que ce soit ──
    foreach ($lignes as $l) {
        $id  = (int) ($l['id_produit'] ?? 0);
        $qty = (int) ($l['qty']        ?? 0);

        if ($id <= 0 || $qty <= 0) throw new Exception("Données incorrectes.");

        // FOR UPDATE : verrouille la ligne pour éviter les conflits simultanés
        $stmt = $pdo->prepare("SELECT stock FROM produits WHERE id = :id FOR UPDATE");
        $stmt->execute([':id' => $id]);
        $produit = $stmt->fetch();

        if (!$produit)              throw new Exception("Produit introuvable (id: {$id}).");
        if ($produit['stock'] < $qty) throw new Exception("Stock insuffisant pour le produit id {$id}.");
    }

    // ── Étape 2 : décrémente le stock de chaque produit commandé ──
    foreach ($lignes as $l) {
        $id  = (int) $l['id_produit'];
        $qty = (int) $l['qty'];

        $stmt = $pdo->prepare("UPDATE produits SET stock = stock - :q WHERE id = :id");
        $stmt->execute([':q' => $qty, ':id' => $id]);
    }

    $pdo->commit(); // Valide toutes les modifications

    // Renvoie la liste des produits mise à jour (stocks décrémentés)
    $produits = $pdo->query("SELECT id, ref, nom, prix_achat, prix_vente, stock FROM produits ORDER BY nom")->fetchAll();
    echo json_encode(['success' => true, 'produits' => $produits]);

} catch (Exception $e) {
    // En cas d'erreur, annule toutes les modifications (rollback)
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
