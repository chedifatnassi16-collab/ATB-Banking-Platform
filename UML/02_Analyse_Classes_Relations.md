# 02 — Analyse des classes et des relations — Domaine bancaire ATB Web

> Document associé : `02_Diagramme_Classes_Domaine_Bancaire.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`.
> Périmètre : plateforme ATB **Web** uniquement (pas d'application mobile).

## 1. Sources analysées

| Source | Ce qu'on y trouve |
|---|---|
| `server/bankingSchema.js` | Les tables PostgreSQL du domaine : `users`, `accounts`, `cards`, `transactions`, `loans`, `loan_requests`, `notifications`, `card_requests`, `account_requests`, `transfer_requests` |
| `server/bankingStore.js` | La logique métier : inscription, connexion, demandes, décisions admin, gestion des utilisateurs |
| `server/index.js` | Les routes API et les contrôles d'accès (`requireAuth`, `requireClient`, `requireAdmin`) |
| `server/auth.js` | Jetons signés (HMAC-SHA256), hachage des mots de passe (scrypt) |
| `server/loanAssistant.js` | Assistant IA crédits : appel à un LLM externe, avec réponses locales en secours |
| `client/src/pages/**` | Les écrans qui utilisent ces données |

**Important :** le backend n'a **pas de couche « modèles »** (pas d'ORM ni de classes JavaScript métier). Les entités existent sous forme de **tables SQL**, manipulées par des fonctions dans `bankingStore.js`. Les classes du diagramme sont donc une **modélisation orientée objet** de ces tables et fonctions.

## 2. Convention de statut

| Statut | Signification | Représentation |
|---|---|---|
| **EXISTANT** | Une table SQL (ou un module) existe et le code l'utilise | Fond blanc, trait plein |
| **CONCEPTUEL** | Utile à la conception, mais absent du code | `«conceptuel»`, fond gris, pointillé |
| **À CONFIRMER** | La structure existe, mais son fonctionnement n'est pas vérifiable dans le code | `«à confirmer»`, fond jaune pâle, pointillé |

Les associations conceptuelles sont dessinées en **trait gris pointillé**.

## 3. Classes retenues (17)

**Bilan : 12 EXISTANTES (dont 1 service et 1 énumération), 4 CONCEPTUELLES, 1 À CONFIRMER.**

| Package | Classe | Statut | Correspondance dans le code |
|---|---|---|---|
| Utilisateurs | `Utilisateur` *(abstraite)* | EXISTANT | Table `users` |
| Utilisateurs | `Client` | EXISTANT | `users.role = 'client'` + middleware `requireClient` |
| Utilisateurs | `Administrateur` | EXISTANT | `users.role = 'admin'` + middleware `requireAdmin` |
| Comptes et cartes | `Compte` | EXISTANT | Table `accounts` |
| Comptes et cartes | `Transaction` | EXISTANT | Table `transactions` |
| Comptes et cartes | `Carte` | EXISTANT | Table `cards` |
| Demandes et virements | `Demande` *(abstraite)* | **CONCEPTUEL** | Pas de table : regroupe les colonnes communes aux 3 tables de demandes (`status`, `admin_id`, `decision_reason`, `decided_at`, `created_at`) |
| Demandes et virements | `DemandeCarte` | EXISTANT | Table `card_requests` |
| Demandes et virements | `DemandeOuvertureCompte` | EXISTANT | Table `account_requests` |
| Demandes et virements | `Virement` | EXISTANT | Table `transfer_requests` |
| Demandes et virements | `Beneficiaire` | **CONCEPTUEL** | Pas de table : le bénéficiaire est saisi à chaque virement (3 modèles codés en dur dans le frontend) |
| Demandes et virements | `StatutDemande` *(énumération)* | EXISTANT | Contraintes `CHECK` : `en_attente`, `approuvee`, `refusee` (+ `executee` pour les virements) |
| Crédits | `DemandeCredit` | EXISTANT | Table `loan_requests` |
| Crédits | `Credit` | **À CONFIRMER** | La table `loans` existe et l'API la lit (`GET /api/client/loans`), mais **aucun code ne crée de crédit** : les lignes viennent des données de démonstration |
| Crédits | `DocumentCredit` | **CONCEPTUEL** | Pas de table ni de téléversement de fichiers |
| Notifications et assistant IA | `Notification` | EXISTANT | Table `notifications` |
| Notifications et assistant IA | `AssistantIACredit` *«service»* | EXISTANT | Module `loanAssistant.js` : aucune table, la conversation n'est pas enregistrée |

### Pourquoi `Client` et `Administrateur` sont des sous-classes

Il n'y a qu'**une seule table** `users`, avec une colonne `role`. L'héritage représente ce rôle (héritage « table unique »). Les deux sous-classes n'ont pas d'attributs propres : elles se distinguent par leurs **responsabilités** (méthodes) et leurs **associations**.

## 4. Attributs

- **Types** : correspondance PostgreSQL → UML : `SERIAL/INT` → `int`, `VARCHAR/TEXT` → `String`, `NUMERIC(14,3)` → `Decimal`, `TIMESTAMPTZ` → `DateTime`, `DATE` → `Date`, `BOOLEAN` → `Boolean`.
- **Visibilité** : attributs privés (`-`), méthodes publiques (`+`).
- **Clés étrangères** (`user_id`, `account_id`, `card_id`, `admin_id`, …) : **pas écrites comme attributs**. Elles sont représentées par les associations, comme le veut l'usage UML.
- **Valeurs observées dans le code** (laissées en `String` pour simplifier) :
  - `Compte.typeCompte` : « Compte Courant » ou « Compte Épargne » (colonne libre, reconnue par une expression régulière dans le code)
  - `Carte.statut` : `active` ou `bloquee` (contrainte `CHECK`)
  - `DemandeCarte.action` : `block` ou `unblock` (contrainte `CHECK`)
  - `DemandeCredit.statut` : `en_attente` par défaut (sans contrainte `CHECK`, d'où `String` plutôt que `StatutDemande`)
- Colonnes omises volontairement : `token_version` (technique, sert à invalider les sessions), `created_card_id` / `savings_account_id` de `account_requests` (voir §6).

## 5. Méthodes (chacune correspond à une fonction réelle)

| Classe | Méthode | Fonction / route dans le code |
|---|---|---|
| Utilisateur | `seConnecter()` | `login()` — `POST /api/auth/login` |
| Utilisateur | `seDeconnecter()` | `logout()` — `POST /api/auth/logout` |
| Utilisateur | `modifierMotDePasse()` | `updatePassword()` — `POST /api/auth/change-password` |
| Utilisateur | `reinitialiserMotDePasse()` | `createPasswordReset()` — `POST /api/auth/forgot-password` |
| Client | `sInscrire()` | `registerClient()` — `POST /api/auth/register` |
| Client | `effectuerVirement()` | `createTransfer()` — `POST /api/client/transfer` |
| Client | `demanderOuvertureCompte()` | `createAccountRequest()` — `POST /api/client/account-requests` |
| Client | `demanderActionCarte(action)` | `createCardRequest()` — `POST /api/client/card/requests` |
| Client | `deposerDemandeCredit()` | `requestLoan()` — `POST /api/client/loans/request` |
| Administrateur | `creerUtilisateur()` / `modifierUtilisateur()` / `supprimerUtilisateur()` | `adminCreateUser()` / `adminUpdateUser()` / `adminDeleteUser()` — `/api/admin/users` |
| Demande | `approuver()` / `refuser(motif)` | `decideCardRequest()`, `decideAccountRequest()`, `decideTransferRequest()` — `POST /api/admin/requests/:type/:id/decision` |
| Notification | `marquerCommeLue()` | `markNotificationsRead()` |
| AssistantIACredit | `repondre(message, historique)` | `askLoanAssistant()` — `POST /api/client/loan-assistant` |

Je n'ai pas ajouté de méthodes de lecture de type « consulter » : ce sont de simples requêtes `SELECT`, qui ne portent aucune règle métier.

## 6. Relations et multiplicités

| Relation | Type | Multiplicités | Justification |
|---|---|---|---|
| Utilisateur ◁— Client, Administrateur | Héritage | — | Colonne `users.role` |
| Demande ◁— DemandeCarte, DemandeOuvertureCompte, Virement | Héritage | — | Colonnes communes et même cycle de décision (`approve` / `reject`) |
| Client ◆— Compte « possède » | Composition | 1 — 1..* | L'inscription et la création par l'admin ouvrent toujours un compte. `ON DELETE CASCADE` |
| Compte ◆— Transaction « enregistre » | Composition | 1 — 0..* | `transactions.account_id`, en cascade |
| Compte ◆— Carte « est associé à » | Composition | 1 — 0..* | `cards.account_id`, en cascade. Le code remplit toujours ce champ (nullable en SQL) |
| Utilisateur ◆— Notification « reçoit » | Composition | 1 — 0..* | `notifications.user_id`, en cascade. Client et admin reçoivent des notifications |
| Client ◆— DemandeCredit « dépose » | Composition | 1 — 0..* | `loan_requests.user_id`, en cascade |
| Client ◆— Credit « détient » | Composition | 1 — 0..* | `loans.user_id`, en cascade |
| DemandeCredit ◆— DocumentCredit « contient » | Composition *(conceptuelle)* | 1 — 0..* | Hypothèse : les pièces justificatives n'ont pas de sens sans leur demande |
| Client — Demande « soumet » | Association | 1 — 0..* | `user_id NOT NULL` dans les 3 tables de demandes |
| Administrateur — Demande « traite » | Association | 0..1 — 0..* | `admin_id` nul tant que la demande est en attente (`ON DELETE SET NULL`) |
| DemandeCarte → Carte « concerne » | Association orientée | 0..* — 1 | `card_id NOT NULL` ; une seule demande en attente par carte (index unique) |
| DemandeOuvertureCompte → Compte « crée » | Association orientée | 0..1 — 0..1 | `created_account_id`, rempli à l'approbation |
| Virement → Compte « débite » | Association orientée | 0..* — 1 | `source_account_id NOT NULL` |
| Virement → Transaction « génère » | Association orientée | 1 — 0..2 | `debit_transaction_id` et `credit_transaction_id` : 0 avant approbation, 1 débit après, + 1 crédit si le RIB bénéficiaire est un compte ATB |
| Client — Beneficiaire « enregistre » | Association *(conceptuelle)* | 1 — 0..* | Hypothèse : carnet de bénéficiaires |
| DemandeCredit — Credit « donne lieu à » | Association *(conceptuelle)* | 0..1 — 0..1 | Hypothèse : une demande approuvée deviendrait un crédit. Aucun lien n'existe entre `loan_requests` et `loans` |
| Client ⇢ AssistantIACredit « utilise » | Dépendance | — | Le client appelle le service sans garder de lien durable (aucune conversation enregistrée) |

**Agrégation** : aucune n'a été retenue. Les liens qui existent sont soit des compositions (suppression en cascade), soit des associations simples (`SET NULL` ou référence). Ajouter une agrégation aurait été artificiel.

**Simplifications** : `account_requests` référence aussi le compte épargne d'origine (`savings_account_id`) et la carte créée (`created_card_id`), et `cards` porte aussi un `user_id`. Ces liens sont omis pour garder le diagramme lisible ; ils se déduisent des associations existantes.

## 7. Classes proposées mais non retenues

| Classe proposée | Décision | Raison |
|---|---|---|
| Role, Permission | Non retenues | Pas de table. Le rôle est une colonne et les permissions sont codées dans les middlewares. Remplacées par l'héritage Client / Administrateur |
| AccountType, CurrentAccount, SavingsAccount | Non retenues | Pas d'attributs propres à chaque type : un attribut `typeCompte` suffit |
| AccountTransaction | Fusionnée | Correspond à `Transaction` |
| BankCard, CardRequest | Renommées | `Carte` et `DemandeCarte` |
| CardType, CardStatus, TransferStatus, LoanStatus, NotificationType | Non retenues (simplification) | Valeurs simples gardées en `String`. Seule `StatutDemande` est une énumération, car elle est partagée par plusieurs classes |
| Transfer, LoanRequest, Loan, LoanDocument | Renommées | `Virement`, `DemandeCredit`, `Credit`, `DocumentCredit` |
| LoanType | Non retenue | Le produit est un texte (« Crédit Sakan », « Mounassib », « personnel ») |
| LoanSimulation | Non retenue | Calcul fait dans le navigateur, jamais enregistré : pas une entité du domaine |
| LoanInstallment (échéance) | Non retenue | Seul `prochaineEcheance` existe ; tableau d'amortissement = perspective |
| AIConversation, AIMessage | Non retenues | L'historique est envoyé par le frontend à chaque appel et n'est pas enregistré. Perspective conceptuelle |
| Service e-mail (SMTP) | Hors domaine | Composant technique (`mail.js`), à placer dans le diagramme de composants |

## 8. Cohérence avec le diagramme 01

| Cas d'utilisation (diagramme 01) | Classes concernées |
|---|---|
| S'inscrire, Se connecter, Se déconnecter, Récupérer son mot de passe | `Utilisateur`, `Client`, `Compte`, `Carte` (créés à l'inscription), `Notification` |
| Consulter ses comptes / l'historique | `Compte`, `Transaction` |
| Demander l'ouverture d'un compte courant | `DemandeOuvertureCompte` → `Compte` |
| Demander le blocage / déblocage d'une carte | `DemandeCarte` → `Carte` |
| Effectuer / consulter un virement | `Virement`, `Compte`, `Transaction` |
| Gérer ses bénéficiaires *(conceptuel)* | `Beneficiaire` *(conceptuel)* |
| Déposer une demande de crédit, Consulter ses crédits | `DemandeCredit`, `Credit` *(à confirmer)* |
| Joindre les pièces justificatives *(conceptuel)* | `DocumentCredit` *(conceptuel)* |
| Interroger l'assistant IA crédits | `AssistantIACredit` |
| Consulter ses notifications | `Notification` |
| Traiter une demande (+ carte / compte / virement) | `Administrateur`, `Demande` et ses 3 sous-classes |
| Gérer les utilisateurs | `Administrateur`, `Utilisateur` |

- Les deux diagrammes ont les mêmes statuts conceptuels : bénéficiaires, pièces justificatives et décision admin sur les crédits sont absents du code. `DemandeCredit` n'hérite donc pas de `Demande`.
- Les **acteurs** Client et Administrateur correspondent aux classes `Client` et `Administrateur`. La classe abstraite `Utilisateur` regroupe ce qui leur est commun : ce n'est pas un acteur supplémentaire, donc pas de contradiction avec la version à 2 acteurs (`01b`).
- L'assistant IA et le SMTP sont des services du serveur, comme dans `01b` : `AssistantIACredit` est un `«service»` interne, et le SMTP est hors du domaine.
- **Écart restant :** la version détaillée `01_...Global.puml` montre encore 6 acteurs, dont Visiteur et les deux systèmes externes. Seule `01b` a été passée à 2 acteurs.

## 9. Hypothèses conceptuelles signalées

1. `Demande` (classe abstraite) n'existe ni comme table ni comme classe dans le code. C'est une factorisation de modélisation.
2. `Credit` est marqué **À CONFIRMER** : on ne sait pas comment un crédit est créé (aucun processus d'octroi dans le code).
3. Les multiplicités `Compte 1 — 0..* Carte` et `Client 1 — 1..* Compte` s'appuient sur le comportement du code, plus strict que le schéma SQL (`account_id` nullable, aucune contrainte « au moins un compte »).
4. `Beneficiaire`, `DocumentCredit` et les associations grises sont des propositions de conception, non implémentées.
5. La syntaxe PlantUML a été relue à la main (pas de rendu disponible localement) : directives, noms uniques, accolades équilibrées, extrémités des relations toutes déclarées.
