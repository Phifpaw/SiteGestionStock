// =====================================================
// js/modules/produits.js
// Chargement des produits depuis le serveur
// et affichage des vues qui en dépendent.
//
// Dépend de :
//   - etat.js (produits, utilisateur, API, setProduits)
//   - dom.js  (el)
// =====================================================

import { produits, utilisateur, API, setProduits } from './etat.js';
import { el } from './dom.js';


// ── Conversion serveur → JS ───────────────────────────

// Le serveur renvoie du snake_case ; on normalise en camelCase ici,
// une seule fois, pour que le reste du code soit uniforme.
export function normaliserProduit(p) {
  return {
    id:        Number(p.id),
    ref:       p.ref,
    nom:       p.nom,
    prixAchat: parseFloat(p.prix_achat),
    prixVente: parseFloat(p.prix_vente),
    stock:     Number(p.stock),
  };
}


// ── Appel API ─────────────────────────────────────────

// Récupère tous les produits depuis le serveur et déclenche l'affichage
export async function chargerProduits() {
  try {
    const res  = await fetch(API.produits);
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    setProduits(data.produits.map(normaliserProduit));
    toutAfficher();

  } catch {
    alert('Impossible de charger les produits.');
  }
}

// Met à jour le stock d'un produit (delta = +1 ou -1)
export async function modifierStock(id, delta) {
  try {
    const res  = await fetch(API.produits, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ action: 'update_stock', id, delta }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    setProduits(data.produits.map(normaliserProduit));
    toutAfficher();

  } catch (err) {
    alert(err.message);
  }
}

// Crée un nouveau produit (formulaire fournisseur)
export async function creerProduit(event) {
  event.preventDefault();

  const nom   = el('p-nom').value.trim();
  const ref   = el('p-ref').value.trim();
  const pa    = parseFloat(el('p-pa').value  || 0);
  const pv    = parseFloat(el('p-pv').value  || 0);
  const stock = parseInt(el('p-stock').value || 0, 10);

  try {
    const res  = await fetch(API.produits, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ action: 'create', nom, ref, prix_achat: pa, prix_vente: pv, stock }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    setProduits(data.produits.map(normaliserProduit));
    toutAfficher();
    el('form-produit').reset();

  } catch (err) {
    alert(err.message);
  }
}


// ── Affichage ─────────────────────────────────────────

// Rafraîchit le tableau dashboard (5 premiers produits + stats)
export function afficherDashboard() {
  // Import dynamique de produits pour avoir la version à jour
  import('./etat.js').then(({ produits }) => {
    el('stat-produits').textContent = produits.length;
    el('stat-stock').textContent    = produits.reduce((t, p) => t + p.stock, 0);
    el('stat-ruptures').textContent = produits.filter(p => p.stock <= 0).length;

    const tbody = el('tbody-dashboard');
    tbody.innerHTML = '';
    produits.slice(0, 5).forEach(p => {
      tbody.insertAdjacentHTML('beforeend', `
        <tr>
          <td>${p.nom}</td>
          <td>${p.ref || '-'}</td>
          <td>${p.prixVente.toFixed(2)} €</td>
          <td>${p.stock}</td>
        </tr>
      `);
    });
  });
}

// Rafraîchit la liste des produits (page fournisseur)
export function afficherProduits() {
  import('./etat.js').then(({ produits }) => {
    const tbody = el('tbody-produits');
    if (!tbody) return;
    tbody.innerHTML = '';

    produits.forEach(p => {
      tbody.insertAdjacentHTML('beforeend', `
        <tr>
          <td>${p.nom}</td>
          <td>${p.ref || '-'}</td>
          <td>${p.prixAchat.toFixed(2)} €</td>
          <td>${p.prixVente.toFixed(2)} €</td>
          <td>${p.stock}</td>
          <td>
            <!-- data-id et data-delta sont lus par le listener de délégation (voir bas de fichier) -->
            <button data-id="${p.id}" data-delta="1">+1</button>
            <button data-id="${p.id}" data-delta="-1">-1</button>
          </td>
        </tr>
      `);
    });
  });
}

// Délégation d'événements sur le tableau produits :
// un seul listener écoute tous les boutons +1 / -1
el('tbody-produits')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-id]');
  if (!btn) return;
  modifierStock(Number(btn.dataset.id), Number(btn.dataset.delta));
});


// ── Rendu global ──────────────────────────────────────

// Appelé après chaque modification de données pour tout resynchroniser
export function toutAfficher() {
  import('./etat.js').then(({ utilisateur }) => {
    afficherDashboard();
    if (utilisateur?.role === 'fournisseur') afficherProduits();
    if (utilisateur?.role === 'client') {
      // Le module commandes gère son propre affichage
      import('./commandes.js').then(m => { m.afficherCatalogue(); m.afficherPanier(); });
    }
  });
}
