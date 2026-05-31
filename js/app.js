// =====================================================
// js/app.js  — Point d'entrée principal
//
// Ce fichier :
//   1. Importe tous les modules
//   2. Expose sur window les fonctions appelées depuis
//      les attributs onclick/onsubmit du HTML
//      (nécessaire car index.html n'est pas un module)
//
// Architecture des modules :
//   etat.js        → état global (produits, panier, utilisateur)
//   dom.js         → raccourcis DOM (el, afficher, cacher)
//   auth.js        → connexion / déconnexion
//   navigation.js  → routage entre les pages
//   produits.js    → appels API produits + affichage fournisseur
//   commandes.js   → panier client + validation commande
// =====================================================

import { choisirRole, soumettreLogin, deconnexion } from './modules/auth.js';
import { allerPage }                                from './modules/navigation.js';
import { creerProduit }                             from './modules/produits.js';
import { validerCommande }                          from './modules/commandes.js';


// ── Exposition globale (liaison HTML ↔ JS) ───────────
// Les attributs onclick="xxx()" dans index.html ont besoin
// que ces fonctions soient sur l'objet window.

window.choisirRole      = choisirRole;
window.soumettreLogin   = soumettreLogin;
window.deconnexion      = deconnexion;
window.allerPage        = allerPage;
window.creerProduit     = creerProduit;
window.validerCommande  = validerCommande;
