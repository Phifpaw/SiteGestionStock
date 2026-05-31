// =====================================================
// js/modules/etat.js
// État global de l'application.
//
// Toutes les données partagées entre modules sont ici.
// On les exporte pour que chaque module puisse les lire
// ou les modifier via les fonctions ci-dessous.
// =====================================================


// ── Données en mémoire ────────────────────────────────

export let produits    = [];   // Liste des produits chargés depuis le serveur
export let panier      = [];   // Lignes du panier client : [{ idProduit, qty }, ...]
export let utilisateur = null; // Objet connecté : { id, nom, email, role }
export let roleChoisi  = 'fournisseur'; // Rôle sélectionné sur l'écran de connexion


// ── Setters (mutations propres depuis l'extérieur) ───

export function setProduits(liste)    { produits    = liste; }
export function setPanier(lignes)     { panier      = lignes; }
export function setUtilisateur(user)  { utilisateur = user;  }
export function setRoleChoisi(role)   { roleChoisi  = role;  }


// ── URLs des points d'entrée PHP ─────────────────────

export const API = {
  login:    'api/login.php',
  produits: 'api/produits.php',
  commande: 'api/commande.php',
  achats:   'api/achats.php',
};
