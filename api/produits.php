<?php
// =====================================================
// api/produits.php
// Gère la liste des produits.
//
// GET  → renvoie tous les produits
// POST → action "create"       : crée un produit
//      → action "update_stock" : modifie le stock (+/- delta)
//
// Toujours renvoie la liste complète à jour après une action.
// =====================================================

require __DIR__ . '/config.php'; // Connexion BDD + header JSON

$methode = $_SERVER['REQUEST_METHOD'];


// ── GET : récupérer la liste des produits ─────────────
if ($methode === 'GET') {
    try {
        $stmt     = $pdo->query("SELECT id, ref, nom, prix_achat, prix_vente, stock FROM produits ORDER BY nom");
        $produits = $stmt->fetchAll();
        echo json_encode(['success' => true, 'produits' => $produits]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Erreur SQL', 'error' => $e->getMessage()]);
    }
    exit;
}


// ── POST : créer ou modifier un produit ───────────────
if ($methode === 'POST') {
    $input  = getJsonInput();
    $action = $input['action'] ?? '';

    try {

        if ($action === 'create') {
            // Récupère et nettoie les données du formulaire
            $nom   = trim($input['nom']        ?? '');
            $ref   = trim($input['ref']        ?? '');
            $pa    = (float) ($input['prix_achat'] ?? 0);
            $pv    = (float) ($input['prix_vente'] ?? 0);
            $stock = (int)   ($input['stock']      ?? 0);

            if ($nom === '' || $ref === '') {
                echo json_encode(['success' => false, 'message' => 'Nom et référence obligatoires.']);
                exit;
            }

            // Insère le nouveau produit en base
            $stmt = $pdo->prepare(
                "INSERT INTO produits (ref, nom, prix_achat, prix_vente, stock)
                 VALUES (:ref, :nom, :pa, :pv, :stock)"
            );
            $stmt->execute([':ref' => $ref, ':nom' => $nom, ':pa' => $pa, ':pv' => $pv, ':stock' => $stock]);

        } elseif ($action === 'update_stock') {
            $id    = (int) ($input['id']    ?? 0);
            $delta = (int) ($input['delta'] ?? 0);

            if ($id <= 0 || $delta === 0) {
                echo json_encode(['success' => false, 'message' => 'Données invalides.']);
                exit;
            }

            // GREATEST(..., 0) empêche le stock de passer sous 0
            $stmt = $pdo->prepare(
                "UPDATE produits SET stock = GREATEST(stock + :delta, 0) WHERE id = :id"
            );
            $stmt->execute([':delta' => $delta, ':id' => $id]);

        } else {
            echo json_encode(['success' => false, 'message' => 'Action inconnue.']);
            exit;
        }

        // Après toute action : renvoie la liste des produits mise à jour
        $produits = $pdo->query("SELECT id, ref, nom, prix_achat, prix_vente, stock FROM produits ORDER BY nom")->fetchAll();
        echo json_encode(['success' => true, 'produits' => $produits]);

    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Erreur SQL', 'error' => $e->getMessage()]);
    }
    exit;
}

// Méthode HTTP non autorisée (ni GET ni POST)
http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Méthode non autorisée.']);
