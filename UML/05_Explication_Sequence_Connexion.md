# 05 — Diagramme de séquence : Connexion (Sprint 2, partie 1)

> Document associé : `05_Diagramme_Sequence_Sprint2_Partie1_Connexion.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

## 1. Ce que fait réellement le code

| Élément | Fichier | Constat |
|---|---|---|
| Pages de connexion | `client/src/pages/EspaceBancaire.jsx` (onglet « Connexion »), `client/src/pages/Login.jsx` | Deux pages, **même logique**. `/espace-bancaire` est accessible depuis l'accueil ; `/login` est utilisée après une déconnexion ou quand une page protégée est ouverte sans session |
| Champs | idem | E-mail (`type="email"`, `required`) et mot de passe (`type="password"`, `required`). Pas d'identifiant bancaire |
| Soumission | idem | `onLogin` / `onSubmit` → `login(email, password)` du contexte. Bouton désactivé pendant l'appel |
| Contexte d'authentification | `src/context/AuthContext.jsx` | `login()` ajoute `account_id` si un compte a été choisi avant la reconnexion (`sessionStorage`), appelle l'API, puis `applySession()` : jeton stocké dans `localStorage` (`atb_token`), `setToken`, `setUser` |
| Route API | `server/index.js` | `POST /api/auth/login` (publique) → `login()`. Résultat nul → **401** « Email ou mot de passe incorrect. » |
| Service d'authentification | `server/bankingStore.js` | `login()` : `SELECT * FROM users WHERE LOWER(email) = LOWER($1)` puis `verifyPassword()`. `issueSession()` : choisit le compte actif (clients seulement), puis `createToken()` |
| Mot de passe et jeton | `server/auth.js` | Mot de passe **haché avec scrypt** + sel aléatoire (`scrypt$sel$hash`), comparaison à temps constant (`timingSafeEqual`). Jeton = `base64url(payload).signature` **HMAC-SHA256**, contenant `uid`, `role`, `acc`, `ver`, `exp` (8 h) |
| Rôles | `index.js`, layouts React | Colonne `users.role` (`client` / `admin`). Serveur : middlewares `requireAuth`, `requireClient`, `requireAdmin`. Front : `ClientLayout` / `AdminLayout` redirigent si le rôle ne correspond pas |
| Redirection | pages de connexion | `admin` → `/admin`, sinon → `/client` |
| Erreurs (front) | pages de connexion | Toute erreur affiche **« Identifiants incorrects. »**, y compris une panne du serveur |

**Mécanisme réel :** ce n'est **ni un JWT standard, ni un cookie, ni une session serveur**. C'est un jeton signé « maison » (format proche d'un JWT, mais propre au projet), stocké dans le `localStorage` et envoyé dans l'en-tête `Authorization: Bearer`. Le serveur peut l'invalider grâce à `token_version` (incrémenté à la déconnexion).

Le backend n'a **pas de contrôleur ni de service séparés en classes**. La route de `index.js` joue le rôle de contrôleur, `bankingStore.js` celui de service, et `auth.js` celui de service de sécurité (mot de passe et jeton).

## 2. Participants

| Participant | Justification |
|---|---|
| Client / Administrateur (acteur) | Les deux rôles se connectent par la même page (acteurs `01b`) |
| Navigateur | Contrôle HTML5 du formulaire, stockage `localStorage`, navigation |
| Page de connexion (EspaceBancaire.jsx) | Formulaire, `onLogin()`, redirection selon le rôle. `Login.jsx` fait exactement la même chose |
| AuthContext (AuthContext.jsx) | État d'authentification partagé (`user`, `token`) et appel de l'API |
| API Express (index.js + bankingStore.js) | Route `/api/auth/login`, fonctions `login()` et `issueSession()`. Même nom de base que dans les diagrammes 03 et 04, avec le fichier de logique concerné |
| auth.js (scrypt + jeton) | Vérification du mot de passe et création du jeton : le « service de gestion des tokens » qui existe bien dans le projet |
| PostgreSQL (atb_bank) | Tables `users` et `accounts` |

## 3. Scénario nominal (connexion réussie)

1. L'utilisateur ouvre `/espace-bancaire` ou `/login`. Le formulaire (e-mail, mot de passe) s'affiche.
2. Il saisit ses identifiants et clique sur « Se connecter ». Le navigateur vérifie que les champs sont remplis et que l'e-mail est bien formé (HTML5).
3. `onLogin()` appelle `AuthContext.login()`, qui envoie `POST /api/auth/login`.
4. Le serveur cherche l'utilisateur par e-mail (sans tenir compte des majuscules) dans `users`, puis vérifie le mot de passe avec **scrypt** par rapport au `password_hash` stocké. Le mot de passe n'est jamais stocké ni comparé en clair.
5. **Client uniquement** : le serveur détermine le compte actif. C'est le compte choisi avant la reconnexion s'il appartient bien au client, sinon son premier compte.
6. `createToken()` crée un jeton signé valable 8 h. Le serveur répond **200** avec `{ token, user }`. `user` contient l'id, l'e-mail, le rôle, le nom, le téléphone, la ville et le compte actif, **jamais** le hash du mot de passe.
7. `AuthContext` enregistre le jeton dans `localStorage` et met à jour l'utilisateur connecté.
8. Redirection : `alt` rôle **admin** → `/admin` (tableau de bord administrateur) ; rôle **client** → `/client` (espace client).

## 4. Scénarios alternatifs

| Scénario | Comportement | Statut |
|---|---|---|
| Champ vide / e-mail mal formé | Le navigateur bloque l'envoi (HTML5). Le serveur ne valide pas lui-même la présence des champs : une requête incomplète ne trouve aucun utilisateur et reçoit 401 | EXISTANT |
| Utilisateur inexistant | **401** « Email ou mot de passe incorrect. » | EXISTANT |
| Mot de passe incorrect | **401**, **même message** que l'utilisateur inexistant : on ne peut pas savoir si un e-mail existe | EXISTANT |
| Erreur interne (ex. base indisponible) | Le gestionnaire renvoie le code par défaut **400** avec le message d'erreur (pas 500) | EXISTANT |
| Backend injoignable | Pas de réponse : erreur réseau côté front | EXISTANT |
| Affichage de l'erreur | Toujours « Identifiants incorrects. », quelle que soit la cause | EXISTANT |
| Connexion réussie client / admin | Redirection vers `/client` ou `/admin` | EXISTANT |
| Compte désactivé ou bloqué | `users` n'a **pas de colonne statut**, et le statut des comptes bancaires n'est pas vérifié à la connexion | **CONCEPTUEL** |
| Limitation des tentatives (anti force brute) | Aucun compteur ni délai d'attente | **CONCEPTUEL** |
| HTTPS en production | En développement, les échanges passent en HTTP ; l'hébergement de production n'est pas défini | **À CONFIRMER** |

Les deux branches d'erreur sont regroupées dans un même `alt` pour garder le diagramme lisible. En réalité, une panne de base de données se produit au moment du `SELECT`.

## 5. Ce qui se passe juste après (non dessiné en détail)

- Comme le jeton a changé, `AuthProvider` appelle aussi `GET /api/auth/me` pour relire l'utilisateur à partir du jeton.
- Chaque appel protégé envoie `Authorization: Bearer` + jeton. `requireAuth` vérifie la signature, l'expiration, le rôle et `token_version`. `requireClient` / `requireAdmin` contrôlent ensuite le rôle.
- `ClientLayout` et `AdminLayout` renvoient vers `/login` sans session, et vers l'autre espace si le rôle ne correspond pas.

Ces points sont résumés dans une note du diagramme. Ils seront utiles pour les diagrammes de l'espace client et de l'administration.

## 6. Sécurité

- **Existant et correct** : mot de passe haché (scrypt + sel), comparaison à temps constant, même message pour un e-mail inconnu et un mauvais mot de passe, jeton signé avec expiration, invalidation par `token_version`, hash jamais renvoyé au front.
- **Le diagramme ne contient aucun identifiant réel ni secret.**
- ⚠️ **Observation sur le code :** `Login.jsx` et `EspaceBancaire.jsx` **pré-remplissent** le formulaire avec un compte de démonstration, et `Login.jsx` **affiche en clair** plusieurs couples e-mail / mot de passe, dont une adresse qui semble personnelle. C'est pratique pour une démo, mais à retirer avant toute mise en ligne ou toute capture d'écran du rapport. Les valeurs ne sont pas reproduites ici.
- **Propositions conceptuelles** : limitation des tentatives, statut actif / bloqué d'un utilisateur, jeton dans un cookie `HttpOnly` plutôt que dans `localStorage`, HTTPS obligatoire.

## 7. Cohérence avec les diagrammes précédents

- **Diagramme 01** : réalise « Se connecter » (UC3 dans `01b`, UC-AUT-02 dans `01`). L'acteur « Client / Administrateur » reprend les 2 acteurs de `01b`.
- **Diagramme 02** : `Utilisateur.seConnecter()`, avec les sous-classes `Client` / `Administrateur` et l'attribut `motDePasseHash`. Le compte actif correspond à l'association `Client 1 — 1..* Compte`.
- **Diagrammes 03 et 04** : mêmes noms (Navigateur, API Express, PostgreSQL), même convention de couleur. Le jeton éventuellement présent, mentionné dans la note du 03 (`GET /api/auth/me`), est celui créé ici.

## 8. Hypothèses et vérification

- **Hypothèse** : `EspaceBancaire.jsx` est la page de connexion principale (lien depuis l'accueil). `Login.jsx` suit la même séquence.
- **Hypothèse** : le message « vérifier que le compte utilisateur est actif » est une proposition. Aucun statut d'utilisateur n'existe en base.
- **Vérification** (relecture manuelle et script, sans moteur de rendu) :
  - un `@startuml` et un `@enduml` ;
  - 7 participants déclarés et utilisés ;
  - 3 `alt` et 1 `opt` équilibrés (au plus 3 niveaux d'imbrication) ;
  - activations appariées ;
  - notes et légende fermées ;
  - aucun identifiant ni secret dans le fichier.
