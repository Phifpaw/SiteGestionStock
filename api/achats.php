<?php
// =====================================================
// api/achats.php
// Enregistre un achat fournisseur (réapprovisionnement).
//
// Reçoit : { id_fournisseur, lignes: [{ id_produit, qty, prix_achat }] }
// Fait :
//   1. Crée un enregistrement dans la table "achats"
//   2. Insère chaque ligne dans "lignes_achat"
//   3. Met à jour le stock et le prix d'achat de chaque produit
//   4. Renvoie la liste des produits mise à jour
//
// Utilise une TRANSACTION : si une ligne échoue, tout est annulé.
// =====================================================

require __DIR__ . '/config.php'; // Connexion BDD + header JSON

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée.']);
    exit;
}

$input         = getJsonInput();
$idFournisseur = (int) ($input['id_fournisseur'] ?? 0);
$lignes        = $input['lignes'] ?? [];

if ($idFournisseur <= 0 || !is_array($lignes) || count($lignes) === 0) {
    echo json_encode(['success' => false, 'message' => 'Données d\'achat incomplètes.']);
    exit;
}

try {
    $pdo->beginTransaction(); // Démarre la transaction

    // ── Étape 1 : crée l'enregistrement principal de l'achat ──
    $stmt = $pdo->prepare(
        "INSERT INTO achats (date_achat, id_fournisseur, note)
         VALUES (NOW(), :idf, 'Achat via interface web')"
    );
    $stmt->execute([':idf' => $idFournisseur]);
    $idAchat = (int) $pdo->lastInsertId(); // Récupère l'id de l'achat créé

    // ── Étape 2 : insère chaque ligne + met à jour stock et prix ──
    foreach ($lignes as $l) {
        $idProd = (int)   ($l['id_produit'] ?? 0);
        $qte    = (int)   ($l['qty']        ?? 0);
        $prix   = (float) ($l['prix_achat'] ?? 0);

        if ($idProd <= 0 || $qte <= 0) throw new Exception("Ligne d'achat invalide.");

        // Insère la ligne dans la table de détail
        $pdo->prepare(
            "INSERT INTO lignes_achat (id_achat, id_produit, qte, prix_unitaire)
             VALUES (:id_achat, :id_prod, :qte, :prix)"
        )->execute([':id_achat' => $idAchat, ':id_prod' => $idProd, ':qte' => $qte, ':prix' => $prix]);

        // Augmente le stock et met à jour le prix d'achat du produit
        $pdo->prepare(
            "UPDATE produits SET stock = stock + :qte, prix_achat = :prix WHERE id = :id_prod"
        )->execute([':qte' => $qte, ':prix' => $prix, ':id_prod' => $idProd]);
    }

    $pdo->commit(); // Valide toutes les modifications

    // Renvoie la liste des produits mise à jour
    $produits = $pdo->query("SELECT id, ref, nom, prix_achat, prix_vente, stock FROM produits ORDER BY nom")->fetchAll();
    echo json_encode(['success' => true, 'produits' => $produits]);

} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack(); // Annule tout si erreur
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
