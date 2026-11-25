# 06 — Diagrammes de séquence : Inscription et Rechargement (Sprint 2, partie 2)

> Documents associés :
> - `06_Diagramme_Sequence_Sprint2_Partie2_Inscription.puml`
> - `06_Diagramme_Sequence_Sprint2_Partie2_Rechargement.puml`
>
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

---

## Partie A — Inscription

### A.1 Fonctionnement réel

| Élément | Fichier | Constat |
|---|---|---|
| Page | `client/src/pages/EspaceBancaire.jsx`, onglet « Inscription » (`/espace-bancaire?tab=register`) | Même page que la connexion (diagramme 05) |
| Champs **réellement présents** | idem | Nom complet\*, e-mail\* (`type="email"`), mot de passe\* (6 caractères min.), téléphone, ville (« Tunis » par défaut), type de compte (Courant / Épargne), numéro de carte\*, expiration\* (MM/AA), type de carte (Classic / Gold / E-Pay). \* = `required` |
| Champs **absents** | — | CIN, date de naissance, adresse, **confirmation du mot de passe** |
| Soumission | idem | `onRegister()` → `AuthContext.register(formulaire)` → `POST /api/auth/register`. Bouton « Création… » pendant l'appel |
| Route | `server/index.js` | `POST /api/auth/register` (publique) → `registerClient()`, réponse **201** |
| Contrôles serveur | `server/bankingStore.js` → `registerClient()` | Nom, e-mail et mot de passe requis ; mot de passe ≥ 6 caractères ; e-mail non utilisé (`SELECT … WHERE LOWER(email) = LOWER($1)`) ; numéro de carte ≥ 12 chiffres ; expiration au format `MM/AA`. Chaque échec → **400** avec un message précis |
| Mot de passe | `server/auth.js` → `hashPassword()` | **scrypt** + sel aléatoire. Seul le hash est enregistré |
| Création | `bankingStore.js` + `db.js` (`withTransaction`) | **Une seule transaction** (`BEGIN … COMMIT`, `ROLLBACK` si erreur) : `users` (rôle client), `accounts` (numéro et RIB générés et vérifiés uniques, **solde initial 100 TND**), `cards` (seuls les 4 derniers chiffres sont gardés, statut actif), `notifications` (« Bienvenue à ATB ») |
| Après création | `issueSession()`, `AuthContext.applySession()` | Le serveur crée directement un jeton : le client est **connecté automatiquement**, son jeton est stocké, puis il est redirigé vers **`/client`** (pas de retour à la page de connexion) |
| Erreurs (front) | `EspaceBancaire.jsx` | Affiche le message du serveur (`err.response.data.error`), sinon « Inscription impossible. » |

### A.2 Participants

Mêmes participants que la connexion (diagramme 05) : **Client**, **Navigateur**, **Page d'inscription (EspaceBancaire.jsx)**, **AuthContext**, **API Express (index.js + bankingStore.js)**, **auth.js (scrypt + jeton)**, **PostgreSQL**. Aucun service de notification externe n'est utilisé : la notification de bienvenue est une ligne écrite dans la table `notifications`.

### A.3 Interactions principales

1. Le client ouvre l'onglet « Inscription ». Le formulaire à 9 champs s'affiche.
2. Le navigateur bloque l'envoi si un champ obligatoire est vide, si l'e-mail est mal formé ou si le mot de passe est trop court (HTML5).
3. `POST /api/auth/register`. Le serveur refait ses contrôles et vérifie que l'e-mail n'est pas déjà utilisé.
4. `alt` :
   - **donnée invalide ou e-mail déjà utilisé** → 400 avec message précis ;
   - **erreur base / réseau** → erreur ;
   - **données valides** → hash du mot de passe, puis **transaction** créant utilisateur, compte, carte et notification.
5. Jeton créé, réponse **201** `{ token, user }`, jeton stocké, redirection vers l'espace client.

### A.4 Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Formulaire et contrôles HTML5 ; contrôles serveur (champs requis, mot de passe ≥ 6, carte ≥ 12 chiffres, format MM/AA) ; e-mail unique ; hash scrypt ; transaction utilisateur + compte + carte + notification ; connexion automatique et redirection `/client` ; messages d'erreur du serveur |
| **CONCEPTUEL** | Vérification d'identité (CIN, pièce d'identité, KYC) ; champs CIN, date de naissance, adresse ; confirmation du mot de passe ; e-mail de confirmation de l'adresse ; contrôle du format du téléphone |
| **À CONFIRMER** | Validité du **numéro de carte** : il n'est vérifié auprès d'aucun système de cartes. L'inscription suppose-t-elle une carte ATB déjà existante ? |

### A.5 Observations sur le code

- Le champ « Numéro de carte » affiche l'exemple `ACCT-000035`, alors que le serveur exige au moins 12 chiffres : un utilisateur qui suit l'exemple sera refusé.
- Le solde initial de 100 TND est inscrit directement sur le compte, sans ligne dans `transactions`.
- Comme pour la connexion, une erreur interne est renvoyée avec le code par défaut **400** (pas 500), et son message technique peut s'afficher à l'utilisateur.
- Le téléphone et la ville ne sont pas obligatoires et leur format n'est pas contrôlé.

---

## Partie B — Rechargement

### B.1 Fonctionnement réel : **non implémenté**

Recherche dans tout le code (`recharg`, `top-up`, `versement`, `deposit`…) :

| Trace trouvée | Fichier | Signification |
|---|---|---|
| Transaction de démonstration `type: 'recharge'`, libellé « Recharge mobile », description « Ooredoo 10 DT », **montant −10** | `server/data/banking.js` | Une recharge de **crédit téléphonique débitée du compte** |
| Catégorie « R = Recharges » dans les règles d'association | `server/data/banking.js`, `AdminRules.jsx` | Analyse statistique uniquement |
| Courbe « recharges » | `AdminStats.jsx` | Données de démonstration figées |

Il n'y a **aucune page, aucune route API, aucune fonction backend et aucune table** dédiée au rechargement. Le diagramme B est donc **entièrement CONCEPTUEL**, ce qu'indiquent son titre, une note en tête et la couleur grise de tous ses messages.

**Choix d'interprétation :** les données du projet décrivent une *recharge mobile* (opérateur + montant, débitée du compte). C'est donc ce scénario qui est modélisé, et non un dépôt d'argent sur le compte, qui serait un autre cas. Ce n'est pas non plus un virement (qui, dans cette application, attend la validation de l'administrateur), ni un paiement par carte.

### B.2 Conception proposée (cohérente avec l'architecture)

| Élément | Proposition | Réutilise l'existant |
|---|---|---|
| Page | `/client/recharge` dans l'espace client | `ClientLayout`, axios avec jeton Bearer automatique |
| Route | `POST /api/client/recharges { operateur, telephone, montant }` | Middlewares `requireAuth` + `requireClient` (**existants**, dessinés en noir) |
| Traitement | Nouvelle fonction dans `bankingStore.js` : verrou du compte actif (`FOR UPDATE`), contrôle du statut et du solde, débit immédiat | Même schéma que `createTransfer()` (verrou, contrôle du solde) et que `withTransaction()` |
| Données | `UPDATE accounts`, `INSERT INTO transactions (type 'recharge', …)`, `INSERT INTO notifications` | **Tables existantes**, aucune nouvelle table nécessaire |
| Débit immédiat | Pas de validation par l'administrateur | Choix de conception : petit montant, à la différence d'un virement |

### B.3 Participants

**Client**, **Navigateur**, **Page Recharge (à créer)** (marquée « conceptuel », fond gris), **API Express (index.js + bankingStore.js)**, **PostgreSQL**. Aucun participant opérateur télécom n'est dessiné : ce service n'existe pas dans le projet, et il est signalé par une note **À CONFIRMER**.

### B.4 Interactions principales (proposées)

1. Le client ouvre « Recharge » et saisit l'opérateur, le numéro et le montant. La page vérifie les champs.
2. `POST /api/client/recharges` avec le jeton. Les middlewares existants rejettent un jeton absent ou expiré (**401**) ou un rôle non client (**403**).
3. Le serveur verrouille le compte actif. `alt` compte introuvable, inactif ou solde insuffisant → 400 / 404.
4. Sinon, une **transaction** débite le solde, enregistre l'opération dans l'historique et crée une notification. Toute erreur → `ROLLBACK` et 500.
5. Réponse **201** avec le nouveau solde, puis affichage de la confirmation.

### B.5 Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** (réutilisé) | Authentification par jeton et contrôle du rôle (`requireAuth`, `requireClient`) ; tables `accounts`, `transactions`, `notifications` ; type de transaction `recharge` présent dans les données ; mécanisme de transaction `withTransaction()` |
| **CONCEPTUEL** | Page Recharge, route `POST /api/client/recharges`, fonction de traitement, contrôles du montant et du numéro, débit, écriture de la transaction et de la notification, redirection vers `/login` sur 401 (aucun intercepteur ne le fait aujourd'hui) |
| **À CONFIRMER** | Intégration avec un opérateur télécom pour créditer réellement la ligne ; sens exact attendu de « rechargement » (recharge mobile, comme dans les données, ou dépôt sur le compte) |

---

## Cohérence avec les diagrammes précédents

- **Diagramme 01** : l'inscription réalise « S'inscrire » (UC2 dans `01b`, UC-AUT-01 dans `01`). Le rechargement correspond au cas **UC20 « Effectuer une recharge téléphonique »**, ajouté dans `01b` avec le statut **CONCEPTUEL** (stéréotype « conceptuel », fond gris, trait pointillé, acteur Client). Le cas et la séquence ont le même statut : rien n'est implémenté. Le diagramme détaillé `01` ne contient pas ce cas.
- **Diagramme 02** : l'inscription correspond à `Client.sInscrire()` et crée un `Utilisateur`, un `Compte`, une `Carte` et une `Notification`, conformément aux compositions `Client 1 — 1..* Compte` et `Compte 1 — 0..* Carte`. La recharge s'appuie sur `Compte` et `Transaction` (attribut `type = 'recharge'`) : aucune nouvelle classe n'est nécessaire.
- **Diagramme 05** : mêmes participants (Page, AuthContext, API Express, auth.js, PostgreSQL) et même mécanisme de jeton (`createToken`, `localStorage`).
- **Diagrammes 03 à 05** : même convention de couleur. Particularité du diagramme de recharge : comme presque tout y est conceptuel, le **gris est la couleur par défaut**, et le **noir** marque les mécanismes existants réutilisés (expliqué dans sa légende).

## Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici.
- **Syntaxe :** relue à la main, puis contrôlée par script :
  - un `@startuml`, un `@enduml` et un `title` par fichier ;
  - tous les participants déclarés et utilisés ;
  - fragments `alt` / `group` équilibrés ;
  - activations appariées ;
  - notes et légendes fermées ;
  - aucun identifiant ni secret.
- **Application :** aucun fichier de l'application n'a été modifié.
