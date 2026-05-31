// =====================================================
// js/modules/dom.js
// Petites fonctions utilitaires pour manipuler le DOM.
//
// Regroupées ici pour éviter de répéter
// document.getElementById() partout dans le code.
// =====================================================


// Raccourci pour document.getElementById()
export const el = (id) => document.getElementById(id);

// Retire la classe "cache" → rend l'élément visible
export const afficher = (id) => el(id)?.classList.remove('cache');

// Ajoute la classe "cache" → masque l'élément
export const cacher   = (id) => el(id)?.classList.add('cache');
