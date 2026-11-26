# 13 — Diagramme de séquence : Session et garde de navigation (Sprint 6, partie 1)

> Document associé : `13_Diagramme_Sequence_Sprint6_Partie1_Session_Garde_Navigation.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

## 1. Mécanisme réel de session

Le projet n'utilise **ni JWT standard, ni cookie, ni session serveur**. Il utilise un **jeton signé « maison »** (déjà décrit dans le diagramme 05).

| Élément | Fichier | Constat |
|---|---|---|
| Format du jeton | `server/auth.js` | `base64url(payload).signature HMAC-SHA256`. Le payload contient `uid`, `role`, `acc` (compte actif), `ver` (`token_version`) et `exp` |
| Durée | `auth.js` | **8 h** (`TOKEN_TTL_MS`), sans renouvellement |
| Stockage | `AuthContext.jsx` | `localStorage` (`atb_token`) |
| Envoi | `api/client.js` | Un **intercepteur de requête** axios ajoute `Authorization: Bearer <jeton>` à chaque appel. **Il n'y a pas d'intercepteur de réponse** : un 401 n'est pas traité globalement |
| Utilisateur connecté | `AuthContext.jsx` → `AuthProvider` | État `user`, `token` et `loading`. Au démarrage, s'il y a un jeton, appel de `GET /api/auth/me` |
| Persistance après actualisation | idem | **Oui** : le jeton reste dans `localStorage`, et `/api/auth/me` reconstruit l'utilisateur. Pendant ce temps, `loading = vrai` |
| Validation serveur | `bankingStore.js` → `getUserFromToken()` | Vérifie la signature (comparaison à temps constant) et l'expiration, **relit l'utilisateur dans PostgreSQL**, refuse si le **rôle** ou la **`token_version`** ne correspondent plus. Pour un client, recalcule le compte actif |
| Déconnexion | `AuthContext.logout()` + `POST /api/auth/logout` | Le serveur **incrémente `token_version`**, ce qui rend inutilisables tous les jetons existants de cet utilisateur. Le front supprime le jeton |
| Déconnexion automatique | `ClientSessionGuard` (`AuthContext.jsx`) | Un **client qui quitte l'espace `/client/*`** (par exemple pour revenir à l'accueil) est **déconnecté automatiquement** |
| Changement de compte | `switchAccount()` | Mémorise le compte choisi, déconnecte, puis oblige à se reconnecter (diagramme 05 : `account_id`) |
| Base de données | table `users` | `role` et `token_version`. **Aucune table de sessions**, aucun statut de compte, aucune table de permissions |

PostgreSQL est un participant du diagramme, car **chaque validation de jeton lit la table `users`** et la déconnexion la modifie.

## 2. Garde de navigation (côté React)

Il n'y a pas de composant `ProtectedRoute` ou `PrivateRoute`. **Ce sont les mises en page qui servent de garde** :

| Route | Garde | Règle |
|---|---|---|
| `/`, `/about`, `/services`, `/dashboard`, `/branches`, `/contact` | aucune | Pages publiques |
| `/login`, `/espace-bancaire`, `/forgot-password` | aucune | Pages publiques. `Login.jsx` redirige un utilisateur **déjà connecté** vers `/admin` ou `/client` |
| `/client/*` | `ClientLayout` | `loading` → « Chargement… » ; pas d'utilisateur → `/login` ; rôle ≠ client → `/admin` |
| `/admin/*` | `AdminLayout` | `loading` → « Chargement… » ; pas d'utilisateur → `/login` ; rôle ≠ admin → `/client` |

- **Actualisation de la page** : la garde **attend la fin du chargement** (`loading`) avant de décider. Il n'y a donc **pas de redirection inutile** vers `/login` quand le jeton est valide.
- **Accès interdit** : aucune page « 403 ». Un utilisateur qui n'a pas le bon rôle est **redirigé vers son propre espace**.

## 3. Protection frontend vs protection backend

| | Frontend (gardes React) | Backend (middlewares Express) |
|---|---|---|
| Rôle | **Confort d'affichage** : empêcher l'affichage d'écrans inutiles et rediriger | **Sécurité réelle** : refuser l'accès aux données |
| Où | `ClientLayout`, `AdminLayout` | `requireAuth`, puis `requireClient` ou `requireAdmin`, sur les routes `/api/client/*` et `/api/admin/*` |
| Contournable ? | **Oui** (outils du navigateur, appel direct à l'API) | **Non** : contrôle refait à **chaque requête**, rôle comparé à la base |
| Réponses | Redirections (`/login`, `/client`, `/admin`) | **401** « Non authentifié. » ; **403** « Accès administrateur requis. » / « Espace client uniquement. » |

**Couverture côté serveur (vérifiée)** :
- toutes les routes `/api/admin/*` ont `requireAuth` + `requireAdmin` ;
- les routes client ont toutes `requireAuth`, et la plupart ont aussi `requireClient`. Exceptions : `/api/client/transactions`, `/card`, `/card/toggle`, `/loans`, `/loans/request`, `/loan-assistant` et `/notifications` n'ont **que `requireAuth`**. Elles exigent donc une connexion, mais un administrateur pourrait les appeler (sans conséquence grave : les données lues sont celles de son propre compte, souvent vides). C'est une **protection incomplète** signalée ici.

## 4. Participants

| Participant | Fichier réel |
|---|---|
| Utilisateur (client / admin) | — |
| Navigateur (localStorage) | Stockage du jeton, navigation |
| AuthContext (AuthProvider) | `client/src/context/AuthContext.jsx` |
| Garde (ClientLayout / AdminLayout) | `client/src/layouts/*.jsx` |
| Page protégée | N'importe quelle page de `/client/*` ou `/admin/*` |
| API Express (index.js + bankingStore.js) | Middlewares `requireAuth`, `requireClient`, `requireAdmin` ; `getUserFromToken()`, `logout()` ; vérification du jeton dans `auth.js` |
| PostgreSQL | Table `users` (rôle, `token_version`) et `accounts` (compte actif) |

## 5. Principales interactions

1. **Ouverture ou actualisation** : `AuthProvider` lit le jeton ; la garde affiche « Chargement… ».
   - `alt` pas de jeton → `user = null` ;
   - jeton présent → `GET /api/auth/me` → contrôle de la signature, de l'expiration, de l'utilisateur, du rôle et de `token_version`. `alt` valide → utilisateur chargé ; invalide → **401**, jeton supprimé.
2. **Décision de la garde** : `alt` pas d'utilisateur → `/login` ; mauvais rôle → l'autre espace ; bon rôle → affichage de la page.
   - La page appelle l'API, et **chaque requête est revérifiée** par les middlewares.
   - `alt` autorisé → données ; 401 / 403 → message ou chargement bloqué (pas de redirection automatique).
3. **Déconnexion** (`opt`, bouton ou départ de l'espace client) : `POST /api/auth/logout` → `token_version + 1` ; suppression locale ; redirection vers `/login`.

## 6. Scénarios alternatifs

| Scénario | Comportement réel | Statut |
|---|---|---|
| **A. Non connecté** | Garde → `/login` (et 401 si l'API est appelée directement) | EXISTANT |
| **B. Jeton expiré** (au chargement ou à l'actualisation) | `/api/auth/me` → 401 → jeton supprimé → garde → `/login` | EXISTANT |
| B. Jeton expiré **pendant l'utilisation** | L'API répond 401, mais **aucun traitement global** : la page affiche une erreur ou reste en chargement, sans redirection | EXISTANT (défaut) ; intercepteur 401 = CONCEPTUEL |
| **C. Jeton invalide** (signature, version changée après déconnexion ou changement de rôle, utilisateur supprimé) | 401 | EXISTANT |
| **D. Rôle insuffisant** | React : redirection vers son propre espace. API : **403** | EXISTANT (pas de page « accès interdit ») |
| **E. Actualisation** | Session conservée (`localStorage` + `/api/auth/me`) ; la garde attend `loading` ; pas de redirection inutile | EXISTANT |
| **F. Déconnexion** | Jeton supprimé côté front **et** invalidé côté serveur (`token_version`) ; ancien jeton → 401 | EXISTANT |
| F. Départ de l'espace client | Déconnexion automatique (`ClientSessionGuard`) | EXISTANT |
| Renouvellement du jeton | Aucun : reconnexion obligatoire après 8 h | CONCEPTUEL |

## 7. Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Jeton signé de 8 h dans `localStorage` ; intercepteur de requête ; `AuthProvider` avec `loading` et `/api/auth/me` ; gardes `ClientLayout` / `AdminLayout` ; redirections selon le rôle ; `requireAuth` (signature, expiration, rôle et `token_version` relus en base) ; `requireClient` / `requireAdmin` ; réponses 401 / 403 ; déconnexion avec invalidation serveur ; déconnexion automatique en quittant l'espace client |
| **CONCEPTUEL** | Intercepteur de **réponse** 401 (déconnexion et redirection automatiques) ; page « accès interdit » ; renouvellement du jeton ; cookie `HttpOnly` au lieu de `localStorage` ; expiration par inactivité ; `requireClient` sur toutes les routes client ; statut actif / bloqué d'un compte |
| **À CONFIRMER** | Aucun élément du scénario. La valeur de `TOKEN_SECRET` en production n'est pas vérifiable (`.env` non lu) : sans elle, une clé temporaire est générée et toutes les sessions sont perdues au redémarrage |

## 8. Sécurité

- ✅ Le backend vérifie **toujours** le jeton et le rôle. Un appel direct à `/api/admin/*` avec un jeton client reçoit **403**.
- ✅ Le rôle est **relu en base** à chaque requête : une rétrogradation ou une déconnexion s'applique immédiatement.
- ✅ La déconnexion invalide le jeton côté serveur, et pas seulement dans le navigateur.
- ⚠️ `localStorage` est lisible par tout script de la page (risque en cas de faille XSS). Un cookie `HttpOnly` est proposé.
- ⚠️ Un jeton expiré en cours d'utilisation n'est pas géré globalement par l'interface.
- ⚠️ Quelques routes client n'ont que `requireAuth` (voir §3).
- ⚠️ Un changement de mot de passe (diagramme 11) n'incrémente pas `token_version` : les sessions déjà ouvertes restent valides.

## 9. Cohérence avec les diagrammes précédents

- **Diagramme 05 (connexion)** : crée le jeton (`createToken`) et le stocke (`localStorage`). Le diagramme 13 montre ce qu'il devient ensuite : validation, persistance, expiration, invalidation.
- **Diagramme 09 (accès administrateur)** : même garde `AdminLayout`, mêmes `requireAuth` + `requireAdmin`, même déconnexion. Le diagramme 13 généralise ce mécanisme aux deux espaces.
- **Diagramme 11 (réinitialisation)** : le remplacement du mot de passe ne touche pas `token_version`. Cette limite est rappelée en §8.
- **Diagrammes 07, 08 et 10** : leurs pages sont des « pages protégées » au sens du diagramme 13 ; leurs `ref` vers la garde renvoient à ce mécanisme.
- **Diagramme 02** : `Utilisateur.seConnecter()` / `seDeconnecter()`. Les sous-classes `Client` et `Administrateur` correspondent à la valeur de `users.role` vérifiée par les gardes et les middlewares.
- **Diagrammes 01 / 01b** : UC3 « Se connecter », UC4 « Se déconnecter », et la note « tous les cas de l'espace client et de l'administration nécessitent une connexion ».

## 10. Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici. Le contrôle par script ci-dessous ne remplace pas un rendu réel.
- **Contrôle par script** (en plus d'une relecture manuelle) :
  - un `@startuml`, un `@enduml` et un `title` ;
  - 3 séparateurs de phase, tous hors des fragments ;
  - 7 participants déclarés et utilisés ;
  - 5 fragments (`alt`, `opt`) équilibrés, au plus 2 niveaux d'imbrication ;
  - activations appariées ;
  - note et légende fermées.
- **Application :** aucun fichier de l'application n'a été modifié, et aucun fichier `.env` n'a été ouvert ni modifié.
