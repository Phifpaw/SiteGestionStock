// =====================================================
// js/modules/navigation.js
// Gère le routage entre les pages de l'application.
//
// Principe : chaque "page" est une <section class="page">
// dans index.html. On affiche celle demandée et on cache
// toutes les autres.
// =====================================================

import { afficher } from './dom.js';


// Affiche la page correspondant à pageId, cache toutes les autres
export function allerPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('cache'));
  afficher('page-' + pageId);

  // La page commandes nécessite un rechargement du catalogue et du panier
  if (pageId === 'commandes') {
    import('./commandes.js').then(m => {
      m.afficherCatalogue();
      m.afficherPanier();
    });
  }
}
