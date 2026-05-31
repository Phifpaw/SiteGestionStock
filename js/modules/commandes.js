// =====================================================
// js/modules/commandes.js
// Gère le panier client et l'envoi de la commande.
//
// Dépend de :
//   - etat.js     (produits, panier, API, setProduits, setPanier)
//   - dom.js      (el)
//   - produits.js (normaliserProduit, toutAfficher)
// =====================================================

import { produits, panier, API, setProduits, setPanier } from './etat.js';
import { el } from './dom.js';
import { normaliserProduit, toutAfficher } from './produits.js';


// ── Affichage du catalogue (produits disponibles) ─────

// N'affiche que les produits avec stock > 0
export function afficherCatalogue() {
  // On importe dynamiquement pour avoir la version à jour de produits
  import('./etat.js').then(({ produits }) => {
    const tbody = el('tbody-catalogue');
    if (!tbody) return;
    tbody.innerHTML = '';

    produits.filter(p => p.stock > 0).forEach(p => {
      tbody.insertAdjacentHTML('beforeend', `
        <tr>
          <td>${p.nom}</td>
          <td>${p.prixVente.toFixed(2)} €</td>
          <td>${p.stock}</td>
          <td><input type="number" min="1" max="${p.stock}" value="1" id="qty-${p.id}" style="width:60px" /></td>
          <td><button data-ajout="${p.id}">Ajouter</button></td>
        </tr>
      `);
    });
  });
}

// Délégation d'événements sur le catalogue
// → évite un onclick inline par ligne
el('tbody-catalogue')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-ajout]');
  if (!btn) return;
  ajouterAuPanier(Number(btn.dataset.ajout));
});


// ── Gestion du panier ─────────────────────────────────

// Ajoute (ou cumule) un produit dans le panier
export function ajouterAuPanier(idProduit) {
  import('./etat.js').then(({ produits, panier }) => {
    const produit = produits.find(p => p.id === idProduit);
    if (!produit) return;

    // Lit la quantité saisie, bornée entre 1 et le stock disponible
    let qty = parseInt(el('qty-' + idProduit)?.value || 1, 10);
    qty = Math.max(1, Math.min(qty, produit.stock));

    const ligneExistante = panier.find(i => i.idProduit === idProduit);
    if (ligneExistante) {
      // Produit déjà au panier → on ajoute la quantité (sans dépasser le stock)
      ligneExistante.qty = Math.min(ligneExistante.qty + qty, produit.stock);
    } else {
      panier.push({ idProduit, qty });
    }

    afficherPanier();
  });
}

// Retire complètement un produit du panier
export function retirerDuPanier(idProduit) {
  import('./etat.js').then(({ panier }) => {
    setPanier(panier.filter(i => i.idProduit !== idProduit));
    afficherPanier();
  });
}

// Rafraîchit le tableau du panier et recalcule le total
export function afficherPanier() {
  import('./etat.js').then(({ produits, panier }) => {
    const tbody = el('tbody-panier');
    if (!tbody) return;

    tbody.innerHTML = '';
    let total = 0;

    panier.forEach(item => {
      const produit = produits.find(p => p.id === item.idProduit);
      if (!produit) return;

      const sousTotal = produit.prixVente * item.qty;
      total += sousTotal;

      tbody.insertAdjacentHTML('beforeend', `
        <tr>
          <td>${produit.nom}</td>
          <td>${item.qty}</td>
          <td>${produit.prixVente.toFixed(2)} €</td>
          <td>${sousTotal.toFixed(2)} €</td>
          <td><button data-retirer="${produit.id}">×</button></td>
        </tr>
      `);
    });

    el('total-panier').textContent = total.toFixed(2) + ' €';
    el('btn-valider').disabled     = panier.length === 0;
    el('msg-panier').textContent   = panier.length === 0 ? 'Ton panier est vide.' : '';
  });
}

// Délégation d'événements sur le panier → boutons "×"
el('tbody-panier')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-retirer]');
  if (!btn) return;
  retirerDuPanier(Number(btn.dataset.retirer));
});


// ── Validation de commande ────────────────────────────

// Envoie la commande au serveur, met à jour les stocks, vide le panier
export async function validerCommande() {
  const { panier } = await import('./etat.js');
  if (panier.length === 0) return;

  try {
    const res  = await fetch(API.commande, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        // Le serveur attend id_produit (snake_case)
        lignes: panier.map(i => ({ id_produit: i.idProduit, qty: i.qty })),
      }),
    });

    const data = await res.json();
    if (!data.success) { alert(data.message || 'Erreur commande.'); return; }

    // Recharge les stocks et vide le panier local
    setProduits(data.produits.map(normaliserProduit));
    setPanier([]);

    toutAfficher();
    el('msg-panier').textContent = '✅ Commande validée !';

  } catch {
    alert('Erreur serveur.');
  }
}
