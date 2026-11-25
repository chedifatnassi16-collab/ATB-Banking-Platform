# 08 — Diagramme de séquence : Virement (Sprint 3, partie 2)

> Document associé : `08_Diagramme_Sequence_Sprint3_Partie2_Virement.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

## 1. Fonctionnement réel

**Un virement se fait en deux temps.**
1. Le client **soumet une demande** : elle est enregistrée « en attente », **sans aucun débit**.
2. L'**administrateur** l'approuve, et c'est seulement là que le virement est exécuté (débit, puis crédit si le bénéficiaire est un compte ATB), ou il la refuse.

Le diagramme montre donc les deux phases, séparées par `== … ==`.

### Frontend — `client/src/pages/client/TransfersPage.jsx` (route `/client/virements`)

| Élément | Constat |
|---|---|
| Chargement | `Promise.all` : `GET /api/client/overview`, `GET /api/client/transactions`, `GET /api/client/requests` |
| Champs | Compte source (liste des comptes du client, compte actif par défaut), nom du bénéficiaire, RIB du bénéficiaire, montant, motif (facultatif) |
| Bénéficiaire | **Saisi à chaque fois** (nom + RIB). Trois modèles « rapides » sont écrits en dur dans le code. Il n'y a **pas** de bénéficiaires enregistrés |
| Contrôles navigateur | Champs requis ; RIB = « TN » + 10 à 24 chiffres (`pattern`) ; montant numérique ≥ 0,001 (pas 0,001) |
| Contrôles React (`onReview`) | Compte source choisi ; montant > 0 ; montant ≤ **solde disponible** (solde − virements en attente sur ce compte) |
| Confirmation | Bouton « Vérifier et confirmer », puis fenêtre « Confirmer le virement » (récapitulatif), puis « Confirmer la demande » |
| Retour | Succès : « Virement enregistré : en attente de validation par l'administration. Aucun montant n'est débité avant approbation. » Échec : message du serveur |
| Historique | « Mes demandes de virement » (statut, motif de décision) + « Historique des virements » (transactions `virement_envoye` / `virement_recu`) |

### Backend — phase 1 : `POST /api/client/transfer` → `createTransfer()`

| Règle | Résultat si non respectée |
|---|---|
| `requireAuth` + `requireClient` | 401 / 403 |
| Nom du bénéficiaire ≥ 2 caractères | 400 |
| RIB normalisé au format `TN` + 10 à 24 chiffres | 400 |
| Montant > 0, **3 décimales max.**, **≤ 1 000 000 TND** | 400 |
| Compte source fourni | 400 |
| **Transaction SQL** : compte source verrouillé (`FOR UPDATE`) **et** appartenant au client connecté (`WHERE id AND user_id`) | 403 « Ce compte source ne vous appartient pas. » |
| Compte source actif | 400 |
| RIB bénéficiaire ≠ RIB du compte source | 400 |
| Montant ≤ solde − total des virements en attente | 400 « Solde disponible insuffisant… » |
| OK → `INSERT transfer_requests` (en attente) + notification au client **et** aux administrateurs | **201** |

### Backend — phase 2 : `POST /api/admin/requests/transfer/:id/decision` → `decideTransferRequest()`

| Étape | Constat |
|---|---|
| Accès | `requireAuth` + `requireAdmin` |
| Anti double traitement | Demande verrouillée (`FOR UPDATE`) ; si elle n'est plus « en attente » → **409** « Cette demande a déjà été traitée. » |
| Refus | Statut `refusee`, **motif facultatif**, notification « Virement refusé… Aucun montant n'a été débité. » |
| Approbation | Recherche du RIB bénéficiaire dans `accounts` ; verrouillage des comptes **dans un ordre fixe** (évite les interblocages) ; nouvelle vérification (compte du client, actif, différent du bénéficiaire, solde suffisant, sinon 409 et la demande reste en attente) ; débit + transaction `virement_envoye` ; **si le bénéficiaire est un compte ATB** : crédit + transaction `virement_recu` + notification au bénéficiaire ; statut `executee` avec les identifiants des transactions ; notification au client |
| Cohérence | Tout se fait dans **une transaction SQL** (`withTransaction` : `BEGIN` / `COMMIT` / `ROLLBACK`). Débit et crédit réussissent ou échouent ensemble. La base interdit aussi un solde négatif (`CHECK (balance >= 0)`) |

### Types de virements pris en charge

| Type | Pris en charge ? |
|---|---|
| Entre deux comptes du même client | **Oui** : le RIB du bénéficiaire est celui d'un autre compte du client (il doit être différent du compte source) |
| Vers un autre client ATB | **Oui** : crédit automatique du compte qui porte ce RIB |
| Vers une autre banque | **Partiel / À CONFIRMER** : la demande est acceptée et le compte source est débité à l'approbation, mais **rien n'est envoyé** vers une autre banque (aucun système interbancaire) |
| Validation administrative | **Oui, toujours** |

## 2. Participants

| Participant | Justification |
|---|---|
| Client | Soumet la demande |
| Navigateur | Contrôles HTML5, affichage |
| Virements (TransfersPage.jsx) | Formulaire, contrôles React, récapitulatif, historique |
| API Express (index.js + bankingStore.js) | Routes et fonctions `createTransfer()` / `decideTransferRequest()`. Il n'y a **pas** de `VirementController` ni de `VirementService` dans le projet |
| PostgreSQL | Tables `accounts`, `transfer_requests`, `transactions`, `notifications` |
| Administrateur | **Nécessaire** : c'est sa décision qui déclenche l'exécution réelle. Sa page (`AdminRequests.jsx`) n'est pas dessinée, pour simplifier |

## 3. Principales interactions

**Phase 1 — demande du client**
1. Chargement de la page : comptes, opérations et demandes, après contrôle du jeton.
2. Le client remplit le formulaire. Le navigateur, puis React (`onReview`), vérifient les champs et le solde disponible.
3. Une fenêtre de récapitulatif s'ouvre, le client confirme, puis `POST /api/client/transfer`.
4. Le serveur refait tous les contrôles, puis ouvre une **transaction** : il verrouille le compte source (qui doit appartenir au client), calcule le solde disponible et enregistre la demande « en attente » avec les notifications.
5. Réponse 201. Le message précise qu'**aucun montant n'est débité**.

**Phase 2 — décision de l'administrateur**
1. L'administrateur envoie sa décision. Dans une transaction, la demande est verrouillée : une demande déjà traitée est refusée (409).
2. `alt` **refus** → statut `refusee` et notification ; **approbation** → nouvelle vérification, **débit** du compte source et transaction `virement_envoye`.
   - `opt` si le RIB est un compte ATB : **crédit** et transaction `virement_recu`.
   - Puis statut `executee` et notifications.
3. Le client voit le résultat au prochain chargement (statut, notification, historique).

## 4. Scénarios alternatifs

| Scénario | Où | Statut |
|---|---|---|
| Champ requis manquant, RIB mal formé, montant < 0,001 | Navigateur (HTML5) | EXISTANT |
| Montant ≤ 0, solde disponible insuffisant | React (`onReview`) **et** serveur (400) | EXISTANT |
| Plus de 3 décimales, montant > 1 000 000 TND, nom trop court | Serveur (400) | EXISTANT |
| Compte source d'un autre client | Serveur (403) | EXISTANT |
| Compte source inactif | Serveur (400) ; revérifié à l'approbation (409) | EXISTANT |
| Virement vers le même compte | Serveur (400 à la demande, 409 à l'approbation) | EXISTANT |
| Utilisateur non authentifié / mauvais rôle | Middlewares (401 / 403) | EXISTANT |
| Solde devenu insuffisant au moment de l'approbation | Serveur (409, la demande reste en attente) | EXISTANT |
| Double traitement d'une même demande | Verrou + contrôle du statut (409) | EXISTANT |
| Échec de mise à jour des soldes / d'écriture d'une transaction | `ROLLBACK` de toute la transaction | EXISTANT |
| Erreur serveur ou réseau | Message d'erreur (le serveur renvoie le code par défaut **400**) | EXISTANT |
| Refus par l'administrateur | Statut `refusee`, motif facultatif, aucun débit | EXISTANT |
| « Bénéficiaire introuvable » | Ne s'applique pas : tout RIB valide est accepté. S'il n'est pas un compte ATB, il est traité comme externe | — |

## 5. Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Formulaire et contrôles (navigateur, React, serveur) ; récapitulatif et confirmation en deux étapes ; plafond **par opération** de 1 000 000 TND ; contrôle de propriété du compte source ; solde disponible (virements en attente déduits) ; demande « en attente » sans débit ; notifications ; validation administrative ; protection contre le double traitement ; verrouillage dans un ordre fixe ; transaction SQL unique pour débit et crédit ; crédit automatique entre comptes ATB ; historique et suivi des demandes |
| **CONCEPTUEL** | Bénéficiaires enregistrés (classe `Beneficiaire` du diagramme 02, UC-VIR-04) ; frais de virement ; plafond journalier ; confirmation par code (OTP) ; écran de détail d'un virement (UC-VIR-03, « à confirmer » dans le diagramme 01) |
| **À CONFIRMER** | Virement vers une **autre banque** : le compte est débité, mais aucun envoi interbancaire n'existe. Comportement voulu pour la démo, ou fonctionnalité incomplète ? |

## 6. Cohérence avec les diagrammes précédents

- **01b** : UC11 « Effectuer un virement » (client) et UC18 « Traiter les demandes » + include UC19 « Notifier le client » (administrateur). **01** : UC-VIR-01, UC-VIR-02, UC-ADM-10 (EXISTANTS), UC-VIR-04 « Gérer ses bénéficiaires » (CONCEPTUEL, comme ici).
- **02** : chaque élément dessiné correspond au diagramme de classes.
  - `Virement` (table `transfer_requests`) hérite de `Demande` : `statut`, `motifDecision`, `approuver()` / `refuser(motif)`.
  - `Virement "0..*" → "1" Compte : débite`, et `Virement "1" → "0..2" Transaction : génère` (0 avant approbation, 1 débit, + 1 crédit si le bénéficiaire est interne).
  - `Administrateur "0..1" — "0..*" Demande : traite`.
  - `Beneficiaire` reste conceptuel.
  - La note du diagramme 02 (« débit et crédit seulement après approbation ») est confirmée.
- **07** : même schéma de demande + décision admin que pour la carte, et même affichage du statut dans « Mes demandes ».
- **05 / 07** : même jeton Bearer et mêmes middlewares. **03 à 07** : mêmes noms de participants et même convention de couleur.

## 7. Observations sur le code

- Une erreur interne est renvoyée avec le code **400** (code par défaut du gestionnaire), et non 500.
- Le motif de refus est **facultatif** pour les virements, alors qu'il est obligatoire pour les demandes de compte.
- Le solde disponible est calculé deux fois, par React et par le serveur. Seul le contrôle serveur, fait sous verrou, fait foi.

## 8. Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici. Le contrôle par script ci-dessous ne remplace pas un rendu réel.
- **Contrôle par script** (en plus d'une relecture manuelle) :
  - un `@startuml`, un `@enduml` et un `title` ;
  - 2 séparateurs de phase ;
  - 6 participants déclarés et utilisés ;
  - 6 fragments (`alt`, `opt`, `group`) équilibrés, au plus 3 niveaux d'imbrication ;
  - activations appariées ;
  - notes et légende fermées ;
  - aucune donnée personnelle ni secret.
- **Application :** aucun fichier de l'application n'a été modifié.
