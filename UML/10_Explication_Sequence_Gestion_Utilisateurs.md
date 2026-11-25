# 10 — Diagramme de séquence : Gestion des utilisateurs (Sprint 4, partie 2)

> Document associé : `10_Diagramme_Sequence_Sprint4_Partie2_Gestion_Utilisateurs.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

## 1. Fonctionnement réel

| Élément | Fichier | Constat |
|---|---|---|
| Page | `client/src/pages/admin/AdminClients.jsx` (menu « Utilisateurs », route `/admin/clients`) | Formulaire « Ajouter / Modifier un utilisateur », filtres par rôle, tableau des utilisateurs, tableau « Demandes de prêt » (lecture seule) |
| Chargement | idem | **`GET /api/admin/overview`** (la route `GET /api/admin/users` existe, mais cette page ne l'utilise pas). Erreur → « Impossible de charger les utilisateurs. » |
| Données de la liste | `bankingStore.js` → `listUsers()` | Champs publics de l'utilisateur (id, e-mail, rôle, nom, téléphone, ville) + type, numéro et solde du **premier** compte + nombre de comptes. **Le hash du mot de passe n'est jamais renvoyé** (`publicUser()`) |
| Tableau | `AdminClients.jsx` | Colonnes Nom, E-mail, Rôle, Compte, Solde, Actions (Modifier, Promouvoir / Rétrograder, Supprimer) |
| Filtres | idem | **Rôle uniquement** (« Tous », « Clients (n) », « Admins (n) »), appliqué **dans le navigateur**. Pas de recherche texte, pas de filtre par statut, pas de pagination |
| Modification | `PUT /api/admin/users/:id` → `adminUpdateUser()` | Nom, e-mail, téléphone, ville, rôle, type et solde du **premier** compte, nouveau mot de passe (facultatif) |
| Changement de rôle | Boutons « Promouvoir » / « Rétrograder » + `window.confirm` | `PUT` avec `{ role }` seul |
| Suppression | `DELETE /api/admin/users/:id` → `adminDeleteUser()` | **Suppression physique** (`DELETE FROM users`), en **cascade** sur les comptes, cartes, opérations, crédits, demandes et notifications. Confirmation « Supprimer définitivement … ? » |
| Création | `POST /api/admin/users` → `adminCreateUser()` | Mot de passe obligatoire. Pour un client : compte, carte et notification sont créés automatiquement |
| Protection | `server/index.js` | `requireAuth` + `requireAdmin` sur les 4 routes |
| Après une action | `AdminClients.jsx` | Message de succès, puis rechargement de la liste ; ou message d'erreur du serveur |

### Opérations réellement disponibles pour l'administrateur

1. Consulter la liste des utilisateurs (avec leur premier compte et son solde).
2. Filtrer la liste par rôle.
3. Modifier un utilisateur, y compris le type et le solde de son premier compte, et lui donner un nouveau mot de passe.
4. Promouvoir un client en administrateur, ou rétrograder un administrateur en client.
5. Supprimer définitivement un utilisateur.
6. Ajouter un utilisateur (client ou administrateur).

**Non disponibles :** activation / désactivation d'un compte (aucune colonne de statut dans `users`), recherche par nom, e-mail, téléphone ou CIN (le CIN n'existe pas), pagination, fiche détaillée (le formulaire de modification pré-rempli est la seule vue détaillée).

## 2. Règles de gestion vérifiées côté serveur

| Règle | Fonction | Message |
|---|---|---|
| E-mail unique | création, modification | « Cet email est déjà utilisé. » |
| Mot de passe ≥ 6 caractères, **haché avec scrypt** | création, modification | « Mot de passe : minimum 6 caractères. » |
| Rôle ∈ {client, admin} | création, modification | « Rôle invalide. » |
| Un admin ne peut pas retirer **son propre** rôle admin | modification | « Vous ne pouvez pas retirer votre propre rôle admin. » |
| Il doit toujours rester **au moins un administrateur** | modification, suppression | « Impossible : il doit rester au moins un administrateur. » / « … dernier administrateur. » |
| Un admin ne peut pas **se supprimer** | suppression (vérifié aussi par la page) | « Vous ne pouvez pas supprimer votre propre compte. » |
| Utilisateur existant | modification, suppression | « Utilisateur introuvable. » |
| Admin rétrogradé en client sans compte → un compte est créé | modification | — |
| Client promu admin → notification « Rôle mis à jour » | modification | — |

Toutes les écritures passent par `withTransaction()` (`BEGIN` / `COMMIT` / `ROLLBACK`). Ces erreurs étant de simples `Error` sans code, le serveur répond avec le code **400** par défaut.

## 3. Participants

**Administrateur**, **Navigateur**, **Utilisateurs (AdminClients.jsx)**, **API Express (index.js + bankingStore.js)**, **PostgreSQL**. Il n'existe ni `UserController` ni `UserService` : les routes de `index.js` et les fonctions de `bankingStore.js` jouent ces rôles. Les middlewares sont montrés comme une étape de l'API. La garde `AdminLayout` est résumée par un fragment `ref` qui renvoie au diagramme 09.

## 4. Principales interactions

1. **Chargement** :
   - `ref` vers la garde AdminLayout ;
   - `GET /api/admin/overview` → `requireAuth` + `requireAdmin` ;
   - `alt` erreur (401 / 403 / serveur / réseau) → message ; succès → lecture PostgreSQL et affichage du tableau.
2. `opt` **filtre par rôle** : traitement local, sans appel API.
3. `alt` **action** (une seule à la fois) :
   - **modifier** → `PUT` avec tous les champs ;
   - **promouvoir / rétrograder** → `PUT { role }` après confirmation ;
   - **supprimer** → contrôle « pas soi-même », confirmation, `DELETE` en cascade ;
   - **ajouter** → `POST`.
4. `alt` **résultat commun** : succès → message et rechargement de la liste ; erreur → `ROLLBACK` et message du serveur.

## 5. Scénarios alternatifs

| Scénario | Comportement | Statut |
|---|---|---|
| Administrateur non authentifié / session expirée | Garde React → `/login` ; API → 401 | EXISTANT |
| Utilisateur sans rôle admin | Garde React → `/client` ; API → 403 | EXISTANT |
| Erreur de chargement | « Impossible de charger les utilisateurs. » | EXISTANT |
| Liste vide | Tableau vide, sans message dédié (en pratique, l'admin connecté apparaît toujours dans la liste) | EXISTANT |
| Utilisateur introuvable | 400 « Utilisateur introuvable. » | EXISTANT |
| Données invalides | Navigateur (nom requis, e-mail valide, mot de passe requis à la création) puis serveur (règles §2) | EXISTANT |
| Modification refusée (son propre rôle, dernier admin, e-mail déjà pris) | 400 + message | EXISTANT |
| Suppression de son propre compte | Bloquée par la page **et** par le serveur | EXISTANT |
| Erreur PostgreSQL | `ROLLBACK`, 400 avec le message d'erreur | EXISTANT |
| Erreur réseau | Message « Action impossible. » ou équivalent | EXISTANT |
| Recherche sans résultat | Ne s'applique pas : il n'y a pas de recherche | — |
| Compte déjà actif / déjà désactivé | Ne s'applique pas : il n'y a pas de statut de compte | — |

## 6. Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Liste (via `/api/admin/overview`) ; filtre par rôle côté navigateur ; modification ; promotion / rétrogradation avec confirmation ; suppression physique en cascade avec confirmation ; création ; règles serveur (§2) ; transactions SQL ; `requireAuth` + `requireAdmin` ; mot de passe haché et jamais renvoyé |
| **CONCEPTUEL** | Activation / désactivation d'un compte (colonne de statut, désactivation « logique » à la place d'une suppression) ; recherche texte ; filtre par statut ; pagination ; fiche détaillée ; journal d'audit des actions de l'administrateur |
| **À CONFIRMER** | **Modification directe du solde** du premier compte par l'administrateur, sans aucune écriture dans `transactions` : est-ce voulu pour la démo ? En production, une telle opération devrait être tracée |

## 7. Sécurité et données personnelles

- **Routes protégées côté serveur** : les 4 routes de gestion exigent un jeton valide **et** le rôle admin. Le masquage React ne fait que s'y ajouter.
- **Mots de passe** : jamais lus ni affichés. Le formulaire de modification laisse le champ vide. Un nouveau mot de passe saisi est envoyé une fois, puis haché avec scrypt. Le diagramme ne montre aucune récupération de mot de passe.
- **Données exposées à l'administrateur** : nom, e-mail, téléphone, ville, rôle, type, numéro et solde du premier compte. Aucun RIB complet ni numéro de carte dans cette liste.
- **Effet d'un changement de rôle** : `requireAuth` compare le rôle du jeton à la base. L'utilisateur concerné perd donc immédiatement ses anciens droits (voir le diagramme 09).
- ⚠️ **Suppression définitive** : elle efface aussi tout l'historique bancaire de l'utilisateur (opérations, demandes). Pour une banque, une désactivation logique serait préférable : c'est la proposition conceptuelle ci-dessus.
- Aucune donnée personnelle réelle ni secret dans le diagramme.

## 8. Cohérence avec les diagrammes précédents

- **Diagramme 09** : même garde `AdminLayout` (résumée par un `ref`), mêmes middlewares `requireAuth` + `requireAdmin`, même jeton. Le diagramme 10 commence là où le 09 s'arrête : l'administrateur, déjà dans son espace, ouvre le menu « Utilisateurs ».
- **Diagramme 02** :
  - `Administrateur.creerUtilisateur()`, `modifierUtilisateur()` et `supprimerUtilisateur()` correspondent exactement aux trois routes `POST` / `PUT` / `DELETE` ;
  - l'héritage `Utilisateur` → `Client` / `Administrateur` correspond au changement de `users.role` (promotion / rétrogradation) ;
  - les compositions `Client ◆— Compte`, `Compte ◆— Carte / Transaction`, `Utilisateur ◆— Notification` expliquent la suppression en cascade (`ON DELETE CASCADE`) ;
  - aucune classe `Role` ni `Permission`, comme dans le code.
- **Diagrammes 01 / 01b** : UC17 « Gérer les utilisateurs » (01b), UC-ADM-04 (01, EXISTANT). La « gestion des comptes bancaires » (UC-ADM-05, « à confirmer » dans le diagramme 01) correspond bien à ce qui est vu ici : seuls le type et le solde du **premier** compte sont modifiables, via la fiche utilisateur.
- **Diagramme 06** : la création par l'administrateur produit les mêmes objets que l'inscription (utilisateur, compte, carte, notification).

## 9. Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici. Le contrôle par script ci-dessous ne remplace pas un rendu réel.
- **Contrôle par script** (en plus d'une relecture manuelle) :
  - un `@startuml`, un `@enduml` et un `title` ;
  - 2 séparateurs de phase ;
  - 5 participants déclarés et utilisés ;
  - 4 fragments (`alt`, `opt`) + 1 `ref`, équilibrés et non imbriqués ;
  - activations appariées (API 5/5, jamais négatives) ;
  - notes et légende fermées ;
  - aucun identifiant ni secret.
- **Application :** aucun fichier de l'application n'a été modifié.
