// =====================================================
// js/modules/auth.js
// Gère la connexion et la déconnexion de l'utilisateur.
//
// Dépend de :
//   - etat.js     (lire/écrire roleChoisi, utilisateur, produits, panier)
//   - dom.js      (el, afficher, cacher)
//   - produits.js (chargerProduits) — importé ici pour être appelé après login
// =====================================================

import { roleChoisi, setRoleChoisi, setUtilisateur, setProduits, setPanier, API } from './etat.js';
import { el, afficher, cacher } from './dom.js';
import { chargerProduits } from './produits.js';


// ── Sélection du rôle (boutons Fournisseur / Client) ──

// Appelé quand l'utilisateur clique sur l'un des boutons de rôle
export function choisirRole(role, bouton) {
  setRoleChoisi(role);

  // Retire le style actif de tous les boutons, puis l'applique au cliqué
  document.querySelectorAll('#choix-role button').forEach(b => b.classList.remove('role-actif'));
  bouton.classList.add('role-actif');
}


// ── Soumission du formulaire de connexion ─────────────

// Appelé via onsubmit dans index.html
export async function soumettreLogin(event) {
  event.preventDefault(); // Empêche le rechargement de la page

  const email = el('email').value.trim();
  const mdp   = el('mdp').value.trim();

  cacher('msg-erreur'); // Efface un éventuel message d'erreur précédent

  try {
    const reponse = await fetch(API.login, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ email, password: mdp, role: roleChoisi }),
    });

    const data = await reponse.json();

    if (!data.success) {
      // Le serveur a refusé → on affiche son message
      el('msg-erreur').textContent = data.message || 'Erreur de connexion.';
      afficher('msg-erreur');
      return;
    }

    // Connexion acceptée → on sauvegarde l'utilisateur et on ouvre l'app
    setUtilisateur(data.user);
    apresConnexion(data.user);

  } catch {
    el('msg-erreur').textContent = 'Erreur serveur.';
    afficher('msg-erreur');
  }
}


// ── Initialisation de l'interface après connexion ─────

function apresConnexion(user) {
  // Affiche le nom et le badge rôle dans le header
  el('nom-user').textContent  = user.nom || user.email;
  el('role-user').textContent = user.role;
  afficher('info-user');

  // Bascule de l'écran login vers l'écran app
  cacher('vue-login');
  afficher('vue-app');

  // N'affiche que le bouton de navigation correspondant au rôle
  if (user.role === 'fournisseur') {
    afficher('btn-nav-produits');
    cacher('btn-nav-commandes');  // ← manquait
} else if (user.role === 'client') {
    afficher('btn-nav-commandes');
    cacher('btn-nav-produits');   // ← manquait
}
  // Charge la liste des produits depuis le serveur
  chargerProduits();
}


// ── Déconnexion ───────────────────────────────────────

// Appelé via onclick="deconnexion()" dans index.html
export function deconnexion() {
  // Remet l'état global à zéro
  setUtilisateur(null);
  setProduits([]);
  setPanier([]);

  // Retour à l'écran de connexion
  cacher('info-user');
  cacher('vue-app');
  afficher('vue-login');

  // Vide le formulaire
  el('form-login').reset();
}
