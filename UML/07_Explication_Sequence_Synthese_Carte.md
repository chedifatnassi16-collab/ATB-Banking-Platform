# 07 — Diagrammes de séquence : Synthèse et Carte (Sprint 3, partie 1)

> Documents associés :
> - `07_Diagramme_Sequence_Sprint3_Partie1_Synthese.puml`
> - `07_Diagramme_Sequence_Sprint3_Partie1_Carte.puml`
>
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

---

## Partie A — Synthèse du compte

### A.1 Fonctionnement réel

| Élément | Fichier | Constat |
|---|---|---|
| Garde de l'espace | `client/src/layouts/ClientLayout.jsx` | Sans utilisateur connecté → redirection `/login`. Rôle admin → redirection `/admin`. Affiche le nom du client (« Bonjour, prénom »). Appelle aussi `GET /api/client/accounts` et `GET /api/client/requests` pour l'en-tête (sélecteur de compte s'il y en a plusieurs, badges) |
| Page Synthèse | `client/src/pages/client/ClientHome.jsx` (route `/client`) | « Chargement… » puis la synthèse, ou « Impossible de charger votre espace. » |
| Appels au chargement | idem | **Deux appels simultanés** : `GET /api/client/overview` et `GET /api/client/account-request/eligibility` |
| Route principale | `server/index.js` | `/api/client/overview`, protégée par `requireAuth` + `requireClient`. Lance **7 lectures en parallèle** (`Promise.all`) : compte actif, liste des comptes, carte, transactions, crédits, notifications, demandes. Garde 8 transactions et 5 notifications, et compte les demandes `en_attente` |
| Éligibilité | `bankingStore.js` → `getAccountRequestEligibility()` | Vrai si le client a un compte Épargne, pas de compte Courant, et aucune demande en attente |
| Tables | PostgreSQL | `accounts`, `cards`, `transactions`, `loans`, `notifications`, `card_requests`, `account_requests`, `transfer_requests` |

**Données réellement affichées par la synthèse :** type de compte, numéro de compte, solde disponible, RIB (avec bouton « Copier »), **5** dernières opérations (libellé, description, date, montant), nombre de notifications non lues, bannière « N demande(s) en attente », bannière « Ouvrez votre compte Courant » si le client est éligible, actions rapides (Virement, Ma carte, Prêt).

**Récupéré mais non affiché sur la synthèse :** la carte, les crédits et la liste des comptes. Le **nom** du client vient de `AuthContext` et s'affiche dans l'en-tête de `ClientLayout`. Le **nombre de comptes** n'est pas affiché : le sélecteur de compte n'apparaît que s'il y en a plus d'un. Il n'y a qu'**un seul solde** (celui du compte actif), pas de distinction « solde disponible / solde comptable ».

### A.2 Participants

**Client**, **Navigateur**, **ClientLayout (garde de l'espace)**, **Synthèse (ClientHome.jsx)**, **API Express (index.js + bankingStore.js)**, **PostgreSQL**. `ClientLayout` est dessiné parce qu'il porte la vérification de session côté interface (scénario « utilisateur non authentifié »).

### A.3 Interactions principales

1. `alt` dans ClientLayout : **aucun utilisateur** → `/login` ; **admin** → `/admin` ; **client** → affichage de la synthèse.
2. `par` : `GET /api/client/overview` (vérification du jeton et du rôle, 7 lectures PostgreSQL) **et** `GET …/eligibility` partent en même temps.
3. `alt` : **200** → affichage des données, avec deux `opt` (bannière des demandes en attente, bannière compte Courant) ; **401 / 403 / erreur serveur ou réseau** → « Impossible de charger votre espace. »

### A.4 Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Garde de l'espace (redirections `/login` et `/admin`) ; état « Chargement… » ; `GET /api/client/overview` avec `requireAuth` + `requireClient` ; 7 lectures parallèles ; affichage type, numéro, solde, RIB, 5 opérations, notifications non lues ; bannières demandes en attente et compte Courant ; message d'erreur unique |
| **CONCEPTUEL** | Message « Aucune opération récente » (aujourd'hui, une liste vide affiche une zone vide) ; déconnexion automatique et retour à `/login` quand le jeton est refusé (401) ; gestion explicite d'un client sans compte |
| **À CONFIRMER** | — |

---

## Partie B — Carte bancaire

### B.1 Fonctionnement réel

| Élément | Fichier | Constat |
|---|---|---|
| Page | `client/src/pages/client/CardPage.jsx` (route `/client/carte`) | « Chargement… » puis la carte |
| Appels au chargement | idem | `Promise.all` : `GET /api/client/card` + `GET /api/client/requests` (seules les demandes de cette carte sont gardées) |
| Lecture | `bankingStore.js` → `getCardByUser()` | **Une seule carte** : celle du compte actif, sinon la première carte du client |
| Informations affichées | `CardPage.jsx` | Libellé (Classic / Gold / E-Pay), numéro masqué, expiration, type (Débit), statut **Active / Bloquée**, historique des demandes (action, date, statut, motif de décision) |
| Demande | `POST /api/client/card/requests` → `createCardRequest()` | **Blocage** (carte active) ou **déblocage** (carte bloquée), motif facultatif (500 caractères max.). Transaction : verrou de la carte, contrôle du statut, une seule demande en attente par carte (vérifiée **et** imposée par un index unique), `INSERT card_requests`, notification au client **et** à tous les administrateurs |
| Erreurs | idem | 400 (action invalide, statut déjà atteint), 404 (carte introuvable), 409 (demande déjà en attente) ; le message du serveur est affiché |
| Demande en attente | `CardPage.jsx` | Le bouton est remplacé par le badge « Demande de blocage / déblocage en attente » |
| Décision admin | `decideCardRequest()` | Approuvée → `cards.status` modifié ; refusée → **motif facultatif**. Notification au client dans les deux cas |

**Ce que le client ne peut pas faire :** demander une **nouvelle carte**. Une carte n'est créée qu'à l'inscription (diagramme 06), lors de la création par un administrateur, ou par une demande d'ouverture de compte Courant. La page n'affiche pas non plus le compte associé (numéro, type).

### B.2 Participants

**Client**, **Navigateur**, **Carte (CardPage.jsx)**, **API Express (index.js + bankingStore.js)**, **PostgreSQL**. L'**administrateur n'est pas un participant** : sa décision a lieu plus tard, dans un autre écran. Elle est résumée par un fragment `ref`, renvoi vers un futur diagramme d'administration.

### B.3 Interactions principales

1. Chargement : les deux appels en parallèle, puis lecture de la carte et des demandes.
2. `alt` **carte trouvée** → affichage ; **aucune carte ou erreur** → la page **reste sur « Chargement… »**, sans message.
3. `alt` **demande déjà en attente** → badge, aucun bouton ; **sinon** → le client confirme, puis `POST /api/client/card/requests` dans une **transaction** :
   - `alt` refus (400 / 404 / 409) → message du serveur ;
   - acceptée → 201, message « Votre demande a été envoyée… », rechargement de la page et badge « en attente ».
4. `ref` : décision de l'administrateur et notification, visibles au prochain chargement.

### B.4 Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Consultation de la carte (libellé, n° masqué, expiration, type, statut) ; historique et suivi des demandes (en attente / approuvée / refusée, avec motif) ; demande de blocage / déblocage avec motif facultatif ; contrôles serveur (action, statut, demande unique en attente) ; transaction ; notifications client et admins ; décision admin et notification |
| **CONCEPTUEL** | Demander une **nouvelle carte** (UC-CRT-03, déjà conceptuel dans le diagramme 01) ; message « Aucune carte » ou message d'erreur au chargement ; affichage du compte associé ; gestion de plusieurs cartes par compte |
| **À CONFIRMER** | Plafond « 2 000 TND », paiement en ligne et sans contact « Activés » : **valeurs fixes dans le code**, aucune donnée en base. Fonctionnalités prévues ou simple décor de démonstration ? |

### B.5 Observations sur le code

- Si le client n'a aucune carte, ou si un appel échoue, `CardPage` reste indéfiniment sur « Chargement… » : `card` reste `null`, et l'erreur n'est pas interceptée.
- Le bouton « Afficher le numéro » montre un préfixe **fixe** (`4556 1200 8891`) suivi des 4 derniers chiffres réels. Ce n'est pas le vrai numéro (la base ne garde que le numéro masqué) : c'est un effet de démonstration (« démo » est indiqué dans l'interface).
- `GET /api/client/card` n'utilise que `requireAuth` (pas `requireClient`), contrairement à `/api/client/requests`.

---

## Cohérence avec les diagrammes précédents

- **01b** : Synthèse → UC8 « Consulter ses comptes et l'historique » ; Carte → UC10 « Demander le blocage / déblocage de sa carte » et UC12 « Suivre ses demandes ». **01** : UC-CPT-01/03/04, UC-CRT-01/02 (EXISTANTS), UC-CRT-03 « Demander une nouvelle carte » (CONCEPTUEL, comme ici).
- **Correction apportée au diagramme 01** : l'analyse (`01_Analyse_Acteurs_Fonctionnalites.md`, UC-ADM-12) indiquait un motif de refus « obligatoire ». En réalité, il n'est obligatoire que pour les demandes d'ouverture de compte ; pour les cartes et les virements, il est facultatif. La ligne a été corrigée. Le diagramme 01 lui-même reste juste (`«extend»` = comportement optionnel).
- **02** : `Compte 1 — 0..* Carte`, `DemandeCarte → Carte` (0..* — 1), `Demande.statut : StatutDemande`, `Demande.approuver()` / `refuser(motif)`, `Client 1 — 0..* Demande`, `Utilisateur 1 — 0..* Notification`. Tout ce qui est dessiné correspond à ces classes et associations.
- **05 et 06** : même jeton Bearer et mêmes middlewares (`requireAuth`, `requireClient`). La carte affichée ici est celle créée à l'inscription (06).
- **03 à 06** : mêmes noms de participants (Navigateur, API Express, PostgreSQL) et même convention de couleur.

## Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici. Un contrôle par script ne remplace pas un rendu réel.
- **Contrôle par script** (en plus d'une relecture manuelle) :
  - un `@startuml`, un `@enduml` et un `title` par fichier ;
  - participants tous déclarés et utilisés ;
  - fragments `alt` / `opt` / `par` / `group` / `ref` équilibrés (au plus 3 niveaux d'imbrication) ;
  - activations appariées ;
  - notes et légendes fermées.
- **Application :** aucun fichier de l'application n'a été modifié.
