# StockMaster — Gestion de stock simplifiée

Application web PHP/JS de gestion de stock avec deux rôles : **fournisseur** et **client**.

---

## Structure du projet

```
stock-simplifie/
│
├── index.html              ← Page unique (SPA) : tout l'HTML de l'app
│
├── css/
│   └── style.css           ← Tous les styles (variables, reset, composants)
│
├── js/
│   ├── app.js              ← Point d'entrée : importe les modules et expose les
│   │                         fonctions sur window pour les onclick HTML
│   └── modules/
│       ├── etat.js         ← État global (produits, panier, utilisateur) + URLs API
│       ├── dom.js          ← Utilitaires DOM (el, afficher, cacher)
│       ├── auth.js         ← Connexion / déconnexion
│       ├── navigation.js   ← Routage entre les pages (allerPage)
│       ├── produits.js     ← API produits + affichage fournisseur + dashboard
│       └── commandes.js    ← Panier client + validation commande
│
└── api/
    ├── config.php          ← Connexion PDO partagée + lecture JSON
    ├── login.php           ← Authentification (clients / fournisseurs)
    ├── produits.php        ← GET liste, POST créer / modifier stock
    ├── achats.php          ← Réapprovisionnement fournisseur (transaction)
    └── commande.php        ← Validation commande client (transaction)
```

---

## Comment lire le code rapidement

### Côté serveur (PHP)
| Fichier | Rôle | Méthodes |
|---|---|---|
| `config.php` | Inclus par tous — connexion BDD + `getJsonInput()` | — |
| `login.php` | Vérifie email/mdp dans `clients` ou `fournisseurs` | POST |
| `produits.php` | Liste tous les produits ; crée ou ajuste le stock | GET / POST |
| `achats.php` | Réappro fournisseur en transaction | POST |
| `commande.php` | Décrémente les stocks en transaction | POST |

### Côté client (JS)
| Module | Rôle |
|---|---|
| `etat.js` | Source de vérité : toutes les données lisent/écrivent ici |
| `dom.js` | `el(id)`, `afficher(id)`, `cacher(id)` |
| `auth.js` | `soumettreLogin()`, `deconnexion()`, `choisirRole()` |
| `navigation.js` | `allerPage('dashboard' \| 'produits' \| 'commandes')` |
| `produits.js` | `chargerProduits()`, `creerProduit()`, `modifierStock()` + affichage |
| `commandes.js` | `ajouterAuPanier()`, `validerCommande()` + affichage panier |

**Flux de données :** toujours `serveur → etat.js → affichage`. Jamais de données locales hors etat.js.

---

## Installation

### Prérequis
- PHP 8+ avec MySQL/MariaDB
- Serveur local (XAMPP, Laragon, MAMP…)

### Base de données
Le nom de la base est défini dans `api/config.php` → `$db_name`.

Tables attendues :
```sql
CREATE TABLE clients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100),
  email VARCHAR(150) UNIQUE,
  mot_de_passe VARCHAR(255)
);

CREATE TABLE fournisseurs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100),
  email VARCHAR(150) UNIQUE,
  mot_de_passe VARCHAR(255)
);

CREATE TABLE produits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref VARCHAR(50),
  nom VARCHAR(150),
  prix_achat DECIMAL(10,2) DEFAULT 0,
  prix_vente DECIMAL(10,2) DEFAULT 0,
  stock INT DEFAULT 0
);

CREATE TABLE achats (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date_achat DATETIME,
  id_fournisseur INT,
  note TEXT
);

CREATE TABLE lignes_achat (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_achat INT,
  id_produit INT,
  qte INT,
  prix_unitaire DECIMAL(10,2)
);
```

Comptes de démo à insérer :
```sql
INSERT INTO fournisseurs (nom, email, mot_de_passe) VALUES ('Demo Fournisseur', 'fournisseur@demo.local', 'demo1234');
INSERT INTO clients      (nom, email, mot_de_passe) VALUES ('Demo Client',      'client@demo.local',      'demo1234');
```

> ⚠️ Les mots de passe sont en clair dans cette version démo. En production, utiliser `password_hash()` / `password_verify()`.

---

## Points d'attention

- **Transactions SQL** : `achats.php` et `commande.php` utilisent des transactions pour garantir la cohérence (tout ou rien).
- **Verrou FOR UPDATE** : `commande.php` verrouille chaque ligne produit avant de vérifier le stock, évitant les conflits en cas d'accès simultané.
- **GREATEST(stock + delta, 0)** : dans `produits.php`, empêche le stock de passer sous zéro via les boutons +1/-1.
- **Délégation d'événements** : les boutons générés dynamiquement dans les tableaux utilisent un seul listener sur le `<tbody>` plutôt qu'un onclick par ligne.
