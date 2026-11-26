# 09 — Diagramme de séquence : Accès administrateur (Sprint 4, partie 1)

> Document associé : `09_Diagramme_Sequence_Sprint4_Partie1_Acces_Administrateur.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

## 1. Mécanisme réel d'accès administrateur

**Il n'existe pas de connexion administrateur séparée.** L'administrateur utilise **la même page** (`/login` ou `/espace-bancaire`), **la même route** (`POST /api/auth/login`) et **le même jeton** que les clients (diagramme 05). Seule la **redirection** change selon le rôle renvoyé par le serveur.

| Étape | Fichier | Constat |
|---|---|---|
| Connexion | `Login.jsx`, `EspaceBancaire.jsx`, `AuthContext.jsx` | Formulaire e-mail + mot de passe, `POST /api/auth/login`. Toute erreur affiche « Identifiants incorrects. » |
| Vérification | `bankingStore.js` → `login()`, `auth.js` | Recherche par e-mail dans `users`, mot de passe vérifié avec **scrypt**. Pour un admin, `issueSession()` ne choisit **aucun compte actif** (`acc = null`) |
| Jeton | `auth.js` → `createToken()` | Jeton signé HMAC-SHA256 contenant `uid`, **`role`**, `acc`, `ver` (`token_version`) et `exp` (**8 h**). Stocké dans `localStorage` (`atb_token`), envoyé dans `Authorization: Bearer` |
| Redirection | pages de connexion | `role === 'admin'` → `/admin`, sinon `/client` |
| Garde React | `layouts/AdminLayout.jsx` | Pendant le chargement de la session : « Chargement… ». Aucun utilisateur → `/login`. Rôle client → `/client`. Admin → menu « Espace Admin » + nom : Vue d'ensemble, Demandes (avec badge), Utilisateurs, Règles d'association, Graphiques, Déconnexion |
| Protection serveur | `server/index.js` | **Toutes** les routes `/api/admin/*` passent par `requireAuth` **puis** `requireAdmin`. Un jeton client reçoit **403** « Accès administrateur requis. » |
| Tableau de bord | `pages/admin/AdminHome.jsx` | `GET /api/admin/overview` → `getAdminOverview()`. Affiche : nombre de clients, dépôts gérés (somme des soldes), nombre d'opérations, nombre de règles d'association, graphique « activité par type », tableau des règles avec Lift > 1 |
| Badge « Demandes » | `AdminLayout.jsx` | `GET /api/admin/requests/counts` à l'ouverture, **toutes les 30 s** et à chaque changement de page |
| Déconnexion | `AuthContext.logout()` | `POST /api/auth/logout` (incrémente `token_version` : le jeton devient inutilisable côté serveur), suppression du jeton local, redirection vers `/login` |

## 2. Comment le système distingue un administrateur d'un client

1. **En base** : la colonne `users.role` (`CHECK (role IN ('client', 'admin'))`). Il n'y a **ni table des rôles ni table des permissions**.
2. **Dans le jeton** : le rôle est écrit dans le jeton signé. À chaque requête, `requireAuth` relit l'utilisateur en base et refuse le jeton si le rôle ou `token_version` ne correspond plus (par exemple après un changement de rôle par un autre administrateur, ou après une déconnexion).
3. **Côté serveur (protection réelle)** : `requireAdmin` (403) sur toutes les routes `/api/admin/*`, `requireClient` sur les routes réservées aux clients.
4. **Côté interface (confort)** : `AdminLayout` et `ClientLayout` redirigent selon le rôle. Ce masquage **ne protège rien à lui seul**. La sécurité repose sur les middlewares du serveur.

## 3. Participants

| Participant | Justification |
|---|---|
| Administrateur | Acteur de `01b` |
| Navigateur | Contrôle HTML5, stockage du jeton, navigation |
| Page de connexion (Login.jsx + AuthContext) | Même page que pour les clients. `AuthContext` est regroupé avec elle pour simplifier (il est détaillé dans le diagramme 05) |
| AdminLayout (garde + menu) | Vérification du rôle côté React, menu, badge, déconnexion |
| Tableau de bord (AdminHome.jsx) | Vue d'ensemble de l'administrateur |
| API Express (index.js + bankingStore.js) | Routes, middlewares `requireAuth` / `requireAdmin`, `login()`, `getAdminOverview()`. Il n'existe ni `AuthController` ni `AuthService` séparés : `auth.js` (scrypt + jeton) est regroupé ici, alors qu'il est un participant propre dans le diagramme 05 |
| PostgreSQL | Tables `users`, `accounts`, `transactions`, `loans`, `loan_requests` et demandes |

## 4. Principales interactions

1. **Connexion** (identique au diagramme 05) :
   - `alt` champ invalide → envoi bloqué ;
   - identifiants faux → 401 ;
   - erreur → même message ;
   - succès → jeton, puis redirection selon le rôle : **admin → `/admin`**, client → `/client`.
2. **Garde React** : `alt` aucun utilisateur → `/login` ; client → `/client` ; admin → menu.
3. **Tableau de bord** : `GET /api/admin/overview` → `requireAuth` + `requireAdmin`.
   - `alt` refus (401 / 403) → la page **reste sur « Chargement admin… »** ;
   - succès → lectures PostgreSQL, puis affichage des indicateurs et graphiques.
4. `loop` **toutes les 30 s** : compteur des demandes en attente pour le badge « Demandes ».
5. `opt` **déconnexion** : invalidation du jeton côté serveur et retour à `/login`.

Les écrans de gestion (Demandes, Utilisateurs, Règles, Graphiques) sont seulement **cités dans le menu**. Leurs scénarios ne sont pas développés ici, comme demandé. La décision sur un virement est déjà décrite dans le diagramme 08.

## 5. Scénarios alternatifs

| Scénario | Comportement | Statut |
|---|---|---|
| Champ vide / e-mail mal formé | Envoi bloqué par le navigateur | EXISTANT |
| Administrateur inexistant / mot de passe incorrect | 401, même message pour les deux cas | EXISTANT |
| Utilisateur avec le rôle client | Connexion réussie, mais redirection vers `/client`. Toute tentative sur `/admin` → redirection React, et toute API admin → **403** | EXISTANT |
| Session expirée ou jeton invalide au rechargement de la page | `AuthProvider` appelle `/api/auth/me`, échoue, supprime le jeton → `AdminLayout` redirige vers `/login` | EXISTANT |
| Jeton expiré pendant l'utilisation | L'API répond 401, mais le tableau de bord n'intercepte pas l'erreur et reste sur « Chargement admin… » | EXISTANT (défaut) |
| Accès refusé à une route admin | 403 « Accès administrateur requis. » | EXISTANT |
| Erreur serveur / réseau à la connexion | « Identifiants incorrects. » (le serveur renvoie le code par défaut 400) | EXISTANT |
| Échec du chargement du tableau de bord | Aucun message (voir ci-dessus) | EXISTANT (défaut) ; message d'erreur = CONCEPTUEL |
| Compte administrateur désactivé ou bloqué | Aucune colonne de statut dans `users` | CONCEPTUEL |

## 6. Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Connexion commune ; scrypt ; jeton signé de 8 h avec rôle et `token_version` ; redirection selon le rôle ; garde `AdminLayout` ; `requireAuth` + `requireAdmin` sur toutes les routes `/api/admin/*` ; tableau de bord (`/api/admin/overview`) ; badge rafraîchi toutes les 30 s ; déconnexion avec invalidation du jeton ; protection contre la suppression du dernier administrateur (gestion des utilisateurs, hors de ce diagramme) |
| **CONCEPTUEL** | Statut actif / bloqué d'un administrateur ; permissions fines (table des rôles et permissions) ; journal d'audit des actions admin ; double authentification ; limitation des tentatives de connexion ; message d'erreur et retour à `/login` quand le tableau de bord échoue |
| **À CONFIRMER** | « Activité par type » et règles d'association : **données de démonstration fixes** (`data/banking.js`), pas des calculs sur la base. Les indicateurs clients, dépôts et opérations sont, eux, lus en base. Également : HTTPS en production (déjà signalé dans le diagramme 05) |

## 7. Sécurité

- **Séparation des droits** : réelle **côté serveur**, grâce aux middlewares sur chaque route. Le masquage React n'est qu'un confort d'interface.
- **Rôle vérifié à chaque requête** : il est lu dans le jeton **et** comparé à la base. Un administrateur rétrogradé en client perd l'accès dès sa requête suivante.
- **Jeton** : signé, valable 8 h, invalidé à la déconnexion. Stocké dans `localStorage`, donc lisible par du JavaScript de la page : un cookie `HttpOnly` serait plus sûr (proposition conceptuelle, déjà notée dans le diagramme 05).
- **Aucune donnée personnelle, aucun mot de passe ni secret** dans le diagramme. Comme signalé pour le diagramme 05, `Login.jsx` affiche en clair des identifiants de démonstration, y compris pour l'administrateur : à retirer avant toute mise en ligne.

## 8. Cohérence avec les diagrammes précédents

- **Diagramme 05 (connexion)** : même formulaire, même route, même vérification scrypt, même jeton et même `localStorage`. Le diagramme 09 en reprend la partie connexion sous une forme condensée et y ajoute la branche « rôle admin ». Le seul écart est volontaire : `auth.js` et `AuthContext` sont regroupés avec leurs voisins pour simplifier.
- **Diagramme 02 (classes)** : `Utilisateur` (abstraite) avec les sous-classes `Client` / `Administrateur`, ce qui correspond exactement à `users.role`. `Utilisateur.seConnecter()` / `seDeconnecter()`. `Administrateur` traite les `Demande` (badge des demandes en attente). Pas de classe `Role` ni `Permission`, conformément au code.
- **Diagrammes 01 / 01b** : UC3 « Se connecter », UC4 « Se déconnecter », UC16 « Consulter le tableau de bord et les statistiques » (UC-ADM-01 / UC-ADM-02 dans 01).
- **Diagrammes 07 / 08** : même garde React (`ClientLayout` ↔ `AdminLayout`) et mêmes middlewares. Le badge compte les demandes de carte, de compte et de virement décrites dans ces diagrammes.

## 9. Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici. Le contrôle par script ci-dessous ne remplace pas un rendu réel.
- **Contrôle par script** (en plus d'une relecture manuelle) :
  - un `@startuml`, un `@enduml` et un `title` ;
  - 2 séparateurs de phase, tous hors des fragments ;
  - 7 participants déclarés et utilisés ;
  - 7 fragments (`alt`, `loop`, `opt`) équilibrés, au plus 3 niveaux d'imbrication ;
  - activations appariées ;
  - notes et légende fermées ;
  - aucun identifiant ni secret.
- **Application :** aucun fichier de l'application n'a été modifié.
