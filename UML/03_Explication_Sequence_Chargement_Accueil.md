# 03 — Diagramme de séquence : chargement de la page d'accueil (Sprint 1, partie 1)

> Document associé : `03_Diagramme_Sequence_Sprint1_Partie1_Accueil.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`.
> Périmètre : ATB Web uniquement.

## 1. Ce que fait réellement le code

| Élément | Fichier | Constat |
|---|---|---|
| Point d'entrée | `client/index.html`, `src/main.jsx` | `index.html` charge `main.jsx`, qui monte `<App/>` (en `StrictMode`) dans `#root` |
| Routage | `src/App.jsx` | `AuthProvider` → `BrowserRouter` → `Routes`. La route `/` affiche `PublicLayout` : `Navbar` + `Home` + `Footer` |
| Page d'accueil | `src/pages/Home.jsx` | Contenu **statique** (bannière, boutons) + bandeau de chiffres. **Un seul appel API** au montage : `fetchStats()` |
| Client HTTP | `src/api/client.js` | axios, `baseURL: '/api'` → `GET /api/stats` |
| Proxy | `vite.config.js` | Le serveur Vite (port 5173) redirige `/api` vers `http://localhost:5000` |
| Route backend | `server/index.js` | `app.get('/api/stats')` → `getFinancialStats()`. **Route publique**, sans authentification. Erreur → HTTP 500 |
| Accès aux données | `server/db.js` | Si PostgreSQL est connecté **et** `USE_FALLBACK=false` : `SELECT * FROM financial_stats ORDER BY year ASC`. Sinon : données locales (`data/fallback.js`) |
| Navbar, Footer | `src/components/` | Composants statiques, sans appel API |

**Il n'y a pas de couche contrôleur / service séparée.** Le gestionnaire de route dans `index.js` joue le rôle de contrôleur, et `getFinancialStats()` dans `db.js` celui de service d'accès aux données. Pour simplifier, ils sont regroupés dans un seul participant, « API Express (index.js + db.js) ».

## 2. Participants

| Participant | Justification |
|---|---|
| Client (acteur) | Personne qui ouvre le site. Même nom que l'acteur de `01b` (dans `01` détaillé, c'est le Visiteur) |
| Navigateur | Reçoit les fichiers, affiche la page |
| Serveur frontend (Vite :5173) | Sert `index.html` et les scripts ; relaie les appels `/api` (proxy) |
| App React (App.jsx + Routeur) | Initialisation, `AuthProvider`, choix de la route `/` |
| Home (pages/Home.jsx) | Composant de la page d'accueil ; appelle `fetchStats()` |
| API Express (index.js + db.js) | Route `/api/stats` + `getFinancialStats()` |
| PostgreSQL (atb_bank) | Table `financial_stats`. Intervient **seulement** si la base est connectée et que `USE_FALLBACK=false` |

Participants **non retenus** : un contrôleur et un service séparés (ils n'existent pas comme fichiers distincts). Navbar et Footer ne font aucun échange, ils sont donc regroupés dans le message « afficher Navbar + Home + Footer ».

## 3. Scénario (numérotation du diagramme)

1. **Chargement de l'application (1 à 7).** Le client ouvre l'URL `/`. Le navigateur récupère `index.html` et les scripts auprès du serveur Vite, puis `main.jsx` monte l'application React. Le routeur associe `/` à `PublicLayout` et affiche Navbar, Home et Footer.
2. **Premier affichage immédiat (8 et 9).** Home s'affiche **sans attendre l'API**, avec des valeurs par défaut écrites dans le code (« 108+ » agences, « 1 600+ » collaborateurs). Les deux autres chiffres (150 MDT, 1982) sont fixes. Le message 10 (indicateur de chargement) est conceptuel.
3. **Chargement des statistiques (11 et suivants).** Après ce premier rendu, `useEffect` appelle `fetchStats()`, qui envoie `GET /api/stats` via le proxy Vite. Le backend exécute `getFinancialStats()` :
   - `alt` PostgreSQL connecté et `USE_FALLBACK=false` → requête SQL sur `financial_stats` ;
   - sinon → données locales `financialStats`.
4. **Mise à jour de l'interface.**
   - `alt` **succès** : réponse 200 avec la liste des années. Home garde la dernière année (`setLatest`), puis affiche le nombre d'agences et de collaborateurs reçu.
   - **erreur** (HTTP 500 ou backend injoignable) : le `catch(() => {})` **ignore l'erreur sans rien afficher**. Les valeurs par défaut restent à l'écran.

## 4. Classification

| Interaction | Statut |
|---|---|
| Chargement `index.html` → `main.jsx` → `App` → routeur → Home | EXISTANT |
| Premier rendu avec valeurs par défaut | EXISTANT |
| `GET /api/stats` → `getFinancialStats()` → PostgreSQL **ou** données locales | EXISTANT |
| Mise à jour du bandeau (`setLatest`) | EXISTANT |
| Erreur ignorée, valeurs par défaut conservées | EXISTANT |
| Indicateur de chargement (squelette ou spinner) pendant l'appel | **CONCEPTUEL** : aucun état `loading` dans `Home.jsx` |
| Message d'erreur + bouton « Réessayer » | **CONCEPTUEL** : aucun affichage d'erreur dans `Home.jsx` |
| Hébergement de l'application en production | **À CONFIRMER** : seul le serveur de développement Vite est configuré. Express ne sert pas les fichiers du frontend |

Les comportements conceptuels sont dessinés en **gris** avec la mention « conceptuel ». L'élément à confirmer est dans une **note jaune**.

## 5. Choix de simplification

- **`GET /api/auth/me`** : quand un jeton `atb_token` est déjà présent dans le navigateur, `AuthProvider` vérifie la session en parallèle. Cet appel ne change rien au contenu de l'accueil, il est donc signalé par une **note** plutôt que dessiné en détail.
- **`ClientSessionGuard`** (déconnexion automatique d'un client qui quitte `/client/*`) : sans effet lors de l'ouverture de l'accueil, non représenté.
- **Mode développement** : `StrictMode` exécute deux fois les effets React, donc `GET /api/stats` part deux fois en développement. Ce détail technique n'est pas représenté.
- Pas de fragment `loop` : aucune répétition dans ce scénario. Pas de fragment `opt` séparé : le seul appel facultatif (`/api/auth/me`) est décrit par une note.

## 6. Cohérence avec les diagrammes précédents

- **Diagramme 01** : le scénario réalise le cas d'utilisation « Consulter les informations publiques » (UC1 dans `01b`, UC-PUB-01 dans `01`). L'acteur s'appelle « Client », comme dans la version à 2 acteurs `01b`.
- **Diagramme 02** : la table `financial_stats` contient des indicateurs publics de la banque. Elle ne fait **pas partie du domaine bancaire** modélisé dans le diagramme de classes, et aucune classe du diagramme 02 n'intervient ici. Ce n'est pas une contradiction : le diagramme 02 couvre les comptes, cartes, demandes, crédits et notifications.
- Les noms des participants reprennent les vrais fichiers (`Home.jsx`, `index.js`, `db.js`), pour faciliter le futur diagramme de composants.

## 7. Vérification

La syntaxe a été relue à la main, sans moteur de rendu :
- un `@startuml` et un `@enduml` ;
- 7 participants déclarés et tous utilisés ;
- 2 fragments `alt`, chacun avec son `else` et son `end` ;
- activations et désactivations équilibrées pour chaque ligne de vie ;
- notes et légende fermées.
