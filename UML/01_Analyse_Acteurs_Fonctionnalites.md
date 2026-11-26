# 01 — Analyse des acteurs et des fonctionnalités — Plateforme Bancaire ATB

> Document associé : `01_Diagramme_Cas_Utilisation_Global.puml`
> Version 1.0 — 24/11/2026 — établi à partir du code source du dépôt `chedy-atb` (branche `feat/espace-bancaire`, copie de travail).

## 1. Périmètre analysé

| Couche | Éléments examinés |
|---|---|
| Frontend (React 19 + Vite) | `client/src/App.jsx` (routes), `pages/`, `pages/client/*`, `pages/admin/*`, `layouts/ClientLayout.jsx`, `layouts/AdminLayout.jsx`, `context/AuthContext.jsx`, `api/client.js` |
| Backend (Node.js + Express 5) | `server/index.js` (routes API + middlewares `requireAuth` / `requireClient` / `requireAdmin`), `bankingStore.js` (logique métier), `auth.js` (jetons HMAC-SHA256, scrypt), `mail.js` (Nodemailer), `loanAssistant.js` (assistant IA) |
| Base de données (PostgreSQL) | `server/bankingSchema.js` : `users`, `accounts`, `cards`, `transactions`, `loans`, `loan_requests`, `notifications`, `card_requests`, `account_requests`, `transfer_requests` ; tables publiques `financial_stats`, `deposit_breakdown`, `services`, `branches`, `contact_messages` |
| Rôles | Colonne `users.role` ∈ {`client`, `admin`} ; contrôle d'accès côté serveur par middleware |
| Mobile | **Aucune application mobile** dans le dépôt. Le frontend React est responsive (media queries dans `public/client-space.css`). |

Le diagramme couvre la plateforme **Web + Mobile** de façon globale. Les cas d'utilisation sont écrits indépendamment du canal. Le canal Web existe ; le canal mobile natif est **CONCEPTUEL**.

## 2. Convention de classification

| Statut | Signification | Représentation dans le diagramme |
|---|---|---|
| **EXISTANT** | Route API, logique serveur et écran présents et reliés entre eux | Fond blanc, trait plein, sans stéréotype |
| **CONCEPTUEL** | Pertinent pour la conception, mais absent du code | `«conceptuel»`, fond gris, trait pointillé |
| **À CONFIRMER** | Présent en partie ou de façon ambiguë : décision à prendre | `«à confirmer»`, fond jaune pâle, trait pointillé |

## 3. Acteurs

### 3.1 Acteurs retenus

| Acteur | Type | Justification dans le code |
|---|---|---|
| **Visiteur** | Principal, humain | Pages publiques (`/`, `/services`, `/branches`, `/dashboard`, `/contact`) et inscription (`POST /api/auth/register`) accessibles sans jeton |
| **Utilisateur authentifié** | Principal, abstrait | Regroupe ce qui est commun aux deux rôles : connexion, déconnexion, mot de passe oublié, notifications (`/api/client/notifications` et `/api/admin/notifications`) |
| **Client** | Principal, spécialise *Utilisateur authentifié* | `role = 'client'`, routes `/api/client/*` protégées par `requireClient`, espace `/client/*` |
| **Administrateur** | Principal, spécialise *Utilisateur authentifié* | `role = 'admin'`, routes `/api/admin/*` protégées par `requireAdmin`, espace `/admin/*` |
| **Service de messagerie (SMTP Gmail / Ethereal)** | Secondaire, système externe | `mail.js` : Nodemailer envoie le mot de passe temporaire (Gmail SMTP, sinon boîte de démonstration Ethereal) |
| **Assistant IA Crédits (LLM externe)** | Secondaire, système externe | `loanAssistant.js` : appel HTTP à des points de terminaison LLM (Llama 3.3 70B, puis Mistral 7B), avec un moteur de réponses local en secours. Le prompt système limite l'assistant au domaine des crédits. |

### 3.2 Acteurs étudiés mais non retenus

| Candidat | Décision | Raison |
|---|---|---|
| Système d'authentification | **Non retenu comme acteur** | C'est un module **interne** (`auth.js` + `getUserFromToken`), pas un système extérieur. En UML, un composant interne n'est pas un acteur. L'authentification apparaît comme une précondition commune (note du diagramme) et sera détaillée dans les diagrammes de séquence et de composants. *À confirmer si un fournisseur d'identité externe (SSO / OAuth) est prévu.* |
| Service de notification (in-app) | **Non retenu comme acteur** | Les notifications in-app sont écrites en base par la fonction interne `notify()` / `notifyAdmins()`. Elles sont représentées par le cas inclus **UC-ADM-13 Notifier l'utilisateur**. Seul l'envoi d'e-mails passe par un système externe (acteur *Service de messagerie*). |
| Base de données PostgreSQL | Non retenue | Ressource interne du système, et non un acteur. Elle figurera dans les diagrammes de composants et de déploiement. |
| Système bancaire central (core banking) / interbancaire | Non retenu | Rien dans l'architecture actuelle ne le justifie : les virements sont exécutés dans la base locale. Perspective possible (voir §6). |

## 4. Cas d'utilisation — inventaire et classification

**Total : 50 cas d'utilisation — 39 EXISTANTS, 8 CONCEPTUELS, 3 À CONFIRMER.**

### Module 1 — Accès public & Authentification

| ID | Cas d'utilisation | Acteur(s) | Statut | Preuve / remarque |
|---|---|---|---|---|
| UC-PUB-01 | Consulter les informations publiques | Visiteur | EXISTANT | `GET /api/bank`, `/stats`, `/stats/deposits`, `/services`, `/branches` ; pages Home, About, Services, Dashboard, Branches |
| UC-PUB-02 | Envoyer un message de contact | Visiteur | EXISTANT | `POST /api/contact` → table `contact_messages` ; page Contact |
| UC-AUT-01 | S'inscrire | Visiteur | EXISTANT | `POST /api/auth/register` (`registerClient`) : crée l'utilisateur, un compte, une carte et une notification de bienvenue ; onglet « Inscription » de `EspaceBancaire.jsx` |
| UC-AUT-02 | Se connecter | Utilisateur | EXISTANT | `POST /api/auth/login` : jeton signé valable 8 h, compte actif facultatif |
| UC-AUT-03 | Se déconnecter | Utilisateur | EXISTANT | `POST /api/auth/logout` : incrémente `token_version`, ce qui invalide le jeton |
| UC-AUT-04 | Récupérer son mot de passe | Utilisateur + Service de messagerie | EXISTANT | `POST /api/auth/forgot-password` : mot de passe temporaire envoyé par e-mail ; page `/forgot-password` |
| UC-AUT-05 | Consulter ses notifications | Utilisateur | EXISTANT | Client : `NotificationsPage` ; Admin : panneau dans `AdminRequests` |
| UC-AUT-06 | Marquer les notifications comme lues | (extend UC-AUT-05) | EXISTANT | `POST /api/client/notifications/read`, `/api/admin/notifications/read` |

### Module 2 — Profil

| ID | Cas d'utilisation | Acteur(s) | Statut | Preuve / remarque |
|---|---|---|---|---|
| UC-PRF-01 | Consulter son profil | Client | EXISTANT | `ProfilePage.jsx` (nom, e-mail, téléphone, ville), en lecture seule |
| UC-PRF-02 | Modifier son mot de passe | (extend UC-PRF-01) | EXISTANT | `POST /api/auth/change-password` ; formulaire « Sécurité » |
| UC-PRF-03 | Modifier ses coordonnées | (extend UC-PRF-01) | **CONCEPTUEL** | Aucun endpoint client de mise à jour du profil (seul l'admin peut modifier via `PUT /api/admin/users/:id`) |

### Module 3 — Comptes bancaires

| ID | Cas d'utilisation | Acteur(s) | Statut | Preuve / remarque |
|---|---|---|---|---|
| UC-CPT-01 | Consulter ses comptes bancaires | Client | EXISTANT | `GET /api/client/accounts`, `/api/client/overview` ; `ClientHome` |
| UC-CPT-02 | Changer de compte actif | (extend UC-CPT-01) | EXISTANT | `switchAccount` (AuthContext) + sélecteur dans `ClientLayout` |
| UC-CPT-03 | Consulter le détail d'un compte (solde, RIB) | Client | EXISTANT | `AccountPage.jsx` : solde, numéro, RIB, bouton « Copier le RIB ». Regroupe « consulter le solde », « consulter les informations du compte » et « consulter le RIB / IBAN » (le RIB est au format `TN59…`) |
| UC-CPT-04 | Consulter l'historique des opérations | Client | EXISTANT | `GET /api/client/transactions` ; filtre entrées / sorties dans `AccountPage` |
| UC-CPT-05 | Demander l'ouverture d'un compte courant | Client | EXISTANT | `POST /api/client/account-requests` ; `CompteCourantPage.jsx`. Réservé aux titulaires d'un compte Épargne ; la demande porte aussi sur une carte |
| UC-CPT-06 | Vérifier l'éligibilité à l'ouverture | (include depuis UC-CPT-05) | EXISTANT | `GET /api/client/account-request/eligibility` ; contrôles repris dans `createAccountRequest` |
| UC-CPT-07 | Demander l'ouverture d'un compte épargne | Client | **CONCEPTUEL** | Aucun flux pour demander un compte Épargne en ligne |
| UC-CPT-08 | Suivre ses demandes | Client | EXISTANT | `GET /api/client/requests` ; `DemandesPage.jsx` : demandes de carte, de compte et de virement, avec statut et motif de décision. **Les demandes de crédit n'y figurent pas** (voir UC-CRD-05) |

### Module 4 — Cartes bancaires

| ID | Cas d'utilisation | Acteur(s) | Statut | Preuve / remarque |
|---|---|---|---|---|
| UC-CRT-01 | Consulter ses cartes | Client | EXISTANT | `GET /api/client/card` ; `CardPage.jsx` (une carte par compte) |
| UC-CRT-02 | Demander le blocage / déblocage d'une carte | Client | EXISTANT | `POST /api/client/card/requests` (`action` ∈ block / unblock) ; une seule demande en attente par carte. Le blocage direct est désactivé (`/card/toggle` renvoie 403) |
| UC-CRT-03 | Demander une nouvelle carte | Client | **CONCEPTUEL** | Pas de demande de carte autonome. Une carte n'est créée qu'à l'inscription, à la création par l'admin, ou par une demande d'ouverture de compte courant (UC-CPT-05) |

### Module 5 — Virements

| ID | Cas d'utilisation | Acteur(s) | Statut | Preuve / remarque |
|---|---|---|---|---|
| UC-VIR-01 | Effectuer un virement | Client | EXISTANT | `POST /api/client/transfer` : crée une demande **en attente de validation**. Contrôles : RIB, propriété du compte source, solde disponible (virements en attente déduits). Le débit n'a lieu qu'après validation (UC-ADM-10) |
| UC-VIR-02 | Consulter ses virements | Client | EXISTANT | Liste `transfer_requests` dans `TransfersPage.jsx` |
| UC-VIR-03 | Consulter le détail d'un virement | (extend UC-VIR-02) | **À CONFIRMER** | Le bénéficiaire, le RIB, la date, le statut et le motif s'affichent dans la ligne de liste, mais il n'existe ni vue ni endpoint de détail dédiés. Décider s'il faut un écran de détail |
| UC-VIR-04 | Gérer ses bénéficiaires | Client | **CONCEPTUEL** | Trois modèles « rapides » sont codés en dur dans le frontend ; aucune table ni endpoint de bénéficiaires |

### Module 6 — Crédits

| ID | Cas d'utilisation | Acteur(s) | Statut | Preuve / remarque |
|---|---|---|---|---|
| UC-CRD-01 | Consulter les offres de crédit | Client | EXISTANT | Liste `PRODUCTS` de `LoansPage.jsx` : Crédit Sakan, Mounassib, personnel |
| UC-CRD-02 | Simuler un crédit | Client | EXISTANT | Calcul côté frontend d'une mensualité estimative (montant, durée, taux indicatif 7,5 %) |
| UC-CRD-03 | Déposer une demande de crédit | Client | EXISTANT | `POST /api/client/loans/request` → `loan_requests` + notification « en cours d'étude » |
| UC-CRD-04 | Joindre les pièces justificatives | (extend UC-CRD-03) | **CONCEPTUEL** | Aucun téléversement de fichier |
| UC-CRD-05 | Suivre une demande de crédit | Client | **CONCEPTUEL** | Aucun endpoint client ne liste `loan_requests`. Le client ne reçoit qu'une notification au moment du dépôt |
| UC-CRD-06 | Consulter ses crédits en cours | Client | EXISTANT | `GET /api/client/loans` (table `loans` : restant, taux, statut, prochaine échéance) |

*« Consulter les conditions et documents nécessaires »* n'a pas de cas d'utilisation propre : l'information existe en partie dans UC-CRD-01 (descriptions courtes) et dans UC-IA-03 (assistant). Une page dédiée serait conceptuelle ; elle a été écartée pour éviter un doublon avec l'assistant.

### Module 7 — Assistant IA Crédits

L'assistant est modélisé par un cas de base, **UC-IA-01**, et des **spécialisations** (généralisation de cas d'utilisation). Ce sont des variantes d'une même interaction : question → réponse, limitée au domaine des crédits.

| ID | Cas d'utilisation | Acteur(s) | Statut | Preuve / remarque |
|---|---|---|---|---|
| UC-IA-01 | Interroger l'assistant IA crédits | Client + Assistant IA (LLM) | EXISTANT | `POST /api/client/loan-assistant` ; chat dans `LoansPage.jsx`, historique limité aux 6 derniers échanges, suggestions de relance ; recentrage poli si la question sort du domaine |
| UC-IA-02 | S'informer sur les produits, taux et durées | (spécialise UC-IA-01) | EXISTANT | Sujets `compare`, `sakan`, `mounassib`, `personnel`, `taux` |
| UC-IA-03 | S'informer sur les documents requis | (spécialise UC-IA-01) | EXISTANT | Sujet `docs` (CIN, justificatifs de revenus, RIB, devis, attestation) |
| UC-IA-04 | Estimer ses mensualités | (spécialise UC-IA-01) | **À CONFIRMER** | Le moteur local renvoie vers le simulateur sans calculer. Le LLM peut donner une estimation, mais aucun calcul déterministe n'est garanti |
| UC-IA-05 | Évaluer son éligibilité | (spécialise UC-IA-01) | **CONCEPTUEL** | L'assistant ne lit aucune donnée du client (revenus, encours) et ne donne que des conseils généraux. Le prompt interdit de promettre une acceptation |

### Module 8 — Administration

| ID | Cas d'utilisation | Acteur(s) | Statut | Preuve / remarque |
|---|---|---|---|---|
| UC-ADM-01 | Consulter le tableau de bord administrateur | Administrateur | EXISTANT | `GET /api/admin/overview` ; `AdminHome.jsx` (indicateurs, compteur de demandes en attente) |
| UC-ADM-02 | Consulter les statistiques | Administrateur | EXISTANT | `AdminStats.jsx` : opérations mensuelles, répartition d'activité, indicateurs ATB (Recharts) |
| UC-ADM-03 | Analyser les règles d'association | Administrateur | EXISTANT | `GET /api/admin/rules` ; `AdminRules.jsx` (support, confiance, lift, interprétation) |
| UC-ADM-04 | Gérer les utilisateurs | Administrateur | EXISTANT | `GET/POST/PUT/DELETE /api/admin/users` ; `AdminClients.jsx`. Garde-fous : impossible de supprimer son propre compte ou le dernier administrateur |
| UC-ADM-05 | Gérer les comptes bancaires | Administrateur | **À CONFIRMER** | Seulement en partie : à l'édition d'un utilisateur, l'admin peut changer le type et le solde du **premier** compte. Pas de gestion propre des comptes (gel, clôture, plusieurs comptes) |
| UC-ADM-06 | Consulter les demandes de crédit | Administrateur | EXISTANT | `loan_requests` renvoyées par `/api/admin/overview`, tableau « Demandes de prêt » en lecture seule |
| UC-ADM-07 | Traiter une demande *(cas parent)* | Administrateur | EXISTANT | `POST /api/admin/requests/:type/:id/decision` (`approve` / `reject`) ; `AdminRequests.jsx` |
| UC-ADM-08 | Traiter une demande de carte | (spécialise UC-ADM-07) | EXISTANT | `decideCardRequest` : applique le blocage ou le déblocage |
| UC-ADM-09 | Traiter une demande d'ouverture de compte | (spécialise UC-ADM-07) | EXISTANT | `decideAccountRequest` : crée le compte courant et la carte si la demande est approuvée |
| UC-ADM-10 | Traiter une demande de virement | (spécialise UC-ADM-07) | EXISTANT | `decideTransferRequest` : exécute le débit et le crédit (transactions) si la demande est approuvée |
| UC-ADM-11 | Traiter une demande de crédit | (spécialise UC-ADM-07) | **CONCEPTUEL** | Pas de type `loan` dans `DECIDERS` : les demandes de crédit restent `en_attente` |
| UC-ADM-12 | Motiver un refus | (extend UC-ADM-07, condition : décision = refus) | EXISTANT | Motif enregistré dans `decision_reason`. **Obligatoire (≥ 3 caractères) seulement pour les demandes d'ouverture de compte** ; facultatif pour les demandes de carte et de virement (corrigé après l'analyse du diagramme 07) |
| UC-ADM-13 | Notifier l'utilisateur | (include depuis UC-ADM-07) | EXISTANT | `notify()` est appelé à chaque décision. Le client voit la notification via UC-AUT-05 |

Fonctionnalités de la liste de départ **non retenues** dans le diagramme :
- *Gérer les notifications (diffusion par l'admin)* : rien n'est prévu dans le code ni dans l'interface. Écarté pour ne pas surcharger le diagramme ; perspective possible.
- *Consulter les messages de contact (admin)* : les messages sont enregistrés en base, mais aucun écran ne les affiche. Perspective possible.

## 5. Relations UML utilisées

| Relation | Usage | Justification |
|---|---|---|
| Généralisation d'acteurs | Client → Utilisateur authentifié ; Administrateur → Utilisateur authentifié | Factorise connexion, déconnexion, récupération du mot de passe et notifications, communes aux deux rôles |
| `«include»` | UC-CPT-05 → UC-CPT-06 ; UC-ADM-07 → UC-ADM-13 | Comportement **toujours** exécuté : contrôle d'éligibilité systématique ; notification émise à chaque décision |
| `«extend»` | AUT-06→AUT-05, PRF-02→PRF-01, PRF-03→PRF-01, CPT-02→CPT-01, VIR-03→VIR-02, CRD-04→CRD-03, ADM-12→ADM-07 | Comportement **optionnel ou conditionnel**, déclenché depuis le cas de base |
| Généralisation de cas d'utilisation | UC-IA-02..05 → UC-IA-01 ; UC-ADM-08..11 → UC-ADM-07 | Variantes d'un même scénario (question à l'assistant ; traitement d'une demande : approuver/refuser → notifier) |

Choix volontaires :
- **Pas de `«include» S'authentifier`** sur chaque cas : cela aurait ajouté une trentaine de liens sans information nouvelle. L'authentification est une **précondition commune**, indiquée dans une note.
- L'Administrateur n'est associé qu'au cas parent UC-ADM-07 : par la généralisation, il hérite des cas spécialisés.

## 6. Préparation des diagrammes suivants (traçabilité)

Les identifiants `UC-xxx-nn` sont la clé de traçabilité pour la suite de la documentation.

| Diagramme suivant | Lien prévu avec ce diagramme |
|---|---|
| **Classes** | Entités issues du schéma PostgreSQL : `Utilisateur` (spécialisé en `Client` / `Administrateur`, comme les acteurs), `Compte`, `Carte`, `Transaction`, `Credit`, `DemandeCredit`, `Notification`, et une classe abstraite `Demande` (`DemandeCarte`, `DemandeCompte`, `DemandeVirement`), qui reflète la généralisation UC-ADM-07 |
| **Séquences** (prioritaires) | UC-AUT-02 Se connecter ; UC-AUT-04 Récupérer son mot de passe (avec le Service de messagerie) ; UC-VIR-01 + UC-ADM-10 (virement soumis puis validé) ; UC-CPT-05 + UC-ADM-09 ; UC-CRT-02 + UC-ADM-08 ; UC-IA-01 (LLM externe, puis repli local) |
| **Activités** | Cycle de vie d'une demande : `en_attente` → `approuvee` / `executee` / `refusee` (avec motif) → notification ; processus de demande de crédit (états actuels et cibles) |
| **Composants** | Front React (pages client / admin, AuthContext, client API) ; API Express (middlewares auth/rôles, bankingStore, loanAssistant, mail) ; PostgreSQL ; services externes SMTP et LLM |
| **Déploiement** | Navigateur (Web / mobile responsive), serveur Vite / statique, serveur Node.js, PostgreSQL, SMTP Gmail, points de terminaison LLM ; application mobile native = conceptuelle |
| **Architecture** | Architecture 3 tiers + 2 intégrations externes ; le canal mobile se brancherait sur la même API REST |

Perspectives conceptuelles hors diagramme : application mobile native avec notifications push, intégration au système bancaire central / interbancaire, authentification forte (OTP), relevés de compte en PDF.

## 7. Difficultés et points d'attention

1. **Pas d'application mobile dans le dépôt** : la dimension « Mobile » est traitée au niveau du canal (cas d'utilisation indépendants du canal) et notée comme conceptuelle, sans diagramme séparé.
2. **Écart entre la liste de départ et le code** : la demande de carte existante est une demande de **blocage / déblocage**, pas une demande de nouvelle carte. La validation admin des **crédits** n'existe pas, alors que celle des cartes, des comptes et des virements existe.
3. **Suivi des crédits incomplet** : `loan_requests` (demandes) et `loans` (crédits accordés) sont deux tables sans lien entre elles. Le client ne voit pas ses demandes.
4. **Gestion des comptes par l'admin** : elle passe par l'édition de l'utilisateur et ne touche que le premier compte, d'où le statut À CONFIRMER.
5. **Rendu** : aucun outil de rendu PlantUML n'est installé localement. La syntaxe a été relue à la main (directives, alias uniques, références résolues, accolades équilibrées) ; le PNG reste à générer avec un éditeur PlantUML en ligne.
