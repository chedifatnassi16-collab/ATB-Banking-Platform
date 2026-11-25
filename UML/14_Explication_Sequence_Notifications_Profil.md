# 14 — Diagrammes de séquence : Notifications et Profil (Sprint 6, partie 2)

> Documents associés :
> - `14_Diagramme_Sequence_Sprint6_Partie2_Notifications.puml`
> - `14_Diagramme_Sequence_Sprint6_Partie2_Profil.puml`
>
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

---

## Diagramme A — Notifications

### A.1 Fonctionnement réel

| Élément | Fichier | Constat |
|---|---|---|
| Page | `client/src/pages/client/NotificationsPage.jsx` (route `/client/notifications`) | En-tête « N notification(s) non lue(s). » ou « Tout est à jour. », bouton **« Tout marquer comme lu »**, filtres **Toutes / Non lues / Lues**, liste (titre, message, date, badge « Nouveau » / « Lu ») |
| Chargement | idem | `fetchNotifications()` au montage. **Pas d'indicateur de chargement** : « Aucune notification. » s'affiche en attendant. **Pas de gestion d'erreur** (`.then` sans `.catch`) |
| Route lecture | `server/index.js` → `GET /api/client/notifications` | `requireAuth` → `getNotificationsByUser()` : `SELECT id, user_id, title, message, category, read, created_at FROM notifications WHERE user_id = $1 ORDER BY created_at DESC, id DESC` |
| Marquage | `POST /api/client/notifications/read` → `markNotificationsRead()` | `UPDATE notifications SET read = TRUE WHERE user_id = $1`, puis renvoi de la liste. **Marque toutes les notifications d'un coup** |
| Filtres | `NotificationsPage.jsx` | Appliqués **dans le navigateur**, sans appel API |
| Compteur ailleurs | `ClientHome.jsx` | Bouton « Notifications (n) » de la synthèse, calculé sur les **5 dernières** notifications renvoyées par `/api/client/overview` (diagramme 07) |
| Création | `bankingStore.js` → `notify()`, `notifyAdmins()` | `INSERT INTO notifications` lors de l'inscription, des demandes de carte / compte / virement, des décisions de l'administrateur, d'un virement reçu, d'une demande de prêt, d'un changement de rôle |
| Table | `notifications` | `id`, `user_id` (→ `users`, `ON DELETE CASCADE`), `title`, `message`, `category`, `read`, `created_at` |
| Administrateur | `AdminRequests.jsx` + `/api/admin/notifications` (`requireAdmin`) | Même principe, affiché sur la page Demandes de l'administrateur. Hors de ce diagramme |

**Absents du code :** marquer **une seule** notification comme lue, page de détail, notifications en temps réel (WebSocket / push), envoi par e-mail. Ces éléments ne sont pas dessinés comme existants.

### A.2 Participants

| Participant | Rôle |
|---|---|
| Client | Consulte ses notifications |
| Navigateur | Affichage |
| Notifications (NotificationsPage.jsx) | Chargement, filtre, marquage |
| API Express (index.js + bankingStore.js) | Routes protégées par `requireAuth`, fonctions de lecture et de marquage |
| PostgreSQL | Table `notifications` |

### A.3 Scénario nominal

1. `ref` vers la garde et la session (diagramme 13), puis ouverture de la page.
2. `GET /api/client/notifications` → `requireAuth` → `SELECT … WHERE user_id = $1`.
3. Affichage de la liste et du nombre de notifications non lues.
4. `opt` filtre local.
5. `opt` « Tout marquer comme lu » → `UPDATE … SET read = TRUE` → liste renvoyée, badges « Lu », « Tout est à jour. ».

### A.4 Scénarios alternatifs

| Scénario | Comportement réel | Statut |
|---|---|---|
| Utilisateur non authentifié | Garde → `/login` (diagramme 13) ; l'API répond 401 | EXISTANT |
| Aucune notification | « Aucune notification. » + « Tout est à jour. » | EXISTANT |
| Erreur de récupération (serveur, réseau, 401) | La liste reste vide, **sans message** | EXISTANT (défaut) |
| Notification introuvable | Ne s'applique pas : pas de consultation unitaire | — |
| Échec du marquage | Aucun changement, **sans message** | EXISTANT (défaut) |

---

## Diagramme B — Profil utilisateur

### B.1 Fonctionnement réel

| Élément | Fichier | Constat |
|---|---|---|
| Page | `client/src/pages/client/ProfilePage.jsx` (route `/client/profil`) | Carte d'identité (initiales, nom, e-mail, « Client ATB »), bloc « Coordonnées » (nom, e-mail, téléphone, ville), bloc « Sécurité » (changement du mot de passe) |
| Source des données | `AuthContext.jsx` (`user`) | **Aucun appel API à l'ouverture** : les informations viennent de l'utilisateur déjà chargé à la connexion ou par `GET /api/auth/me` (diagramme 13) |
| Coordonnées | idem | **Lecture seule** : aucun formulaire ni aucune route pour que le client modifie son nom, son e-mail, son téléphone ou sa ville (seul l'administrateur le peut, diagramme 10) |
| Formulaire « Sécurité » | idem | Mot de passe actuel, nouveau (6 caractères min.), **confirmation**. Les trois champs sont `required`. React vérifie que nouveau = confirmation |
| Route | `server/index.js` → `POST /api/auth/change-password` | `requireAuth` → `updatePassword()` |
| Traitement | `bankingStore.js` → `updatePassword()` | `SELECT * FROM users WHERE id = $1` ; vérification du mot de passe actuel (**scrypt**) ; nouveau ≥ 6 caractères ; `UPDATE users SET password_hash = …` ; renvoi de l'utilisateur **sans le hash** |
| Messages | `ProfilePage.jsx` | « Les mots de passe ne correspondent pas. », « Mot de passe mis à jour. » (champs vidés), message du serveur ou « Échec de la mise à jour. » |
| Table | `users` | Champs du profil : `full_name`, `email`, `phone`, `city`, `role`, `created_at` ; `password_hash` jamais renvoyé |

### B.2 Participants

| Participant | Rôle |
|---|---|
| Client | Consulte son profil, change son mot de passe |
| Navigateur | Contrôle HTML5, affichage |
| Profil (ProfilePage.jsx) | Affichage, contrôle de la confirmation, envoi |
| AuthContext (AuthContext.jsx) | Fournit les informations de l'utilisateur connecté (source du profil affiché) |
| API Express (index.js + bankingStore.js) | Route `change-password`, vérification scrypt |
| PostgreSQL | Table `users` |

### B.3 Scénario nominal

1. `ref` vers la garde et la session, puis ouverture de la page.
2. Lecture de `user` dans `AuthContext` → affichage en lecture seule (**pas d'appel API**).
3. `opt` changement du mot de passe : contrôle HTML5, puis contrôle « nouveau = confirmation » par React.
   - `alt` différent → message ;
   - identique → `POST /api/auth/change-password` → vérification du mot de passe actuel → `UPDATE password_hash` → « Mot de passe mis à jour. ».

### B.4 Scénarios alternatifs

| Scénario | Comportement réel | Statut |
|---|---|---|
| Utilisateur non authentifié | Garde → `/login` ; l'API répond 401 | EXISTANT |
| Profil introuvable | Le profil affiché vient d'`AuthContext` ; côté serveur, un utilisateur introuvable donne « Mot de passe actuel incorrect. » (400) | EXISTANT |
| Champs manquants | Bloqués par HTML5 | EXISTANT |
| Confirmation différente | Message de React, sans appel API | EXISTANT |
| Mot de passe actuel incorrect / nouveau trop court | 400 + message du serveur | EXISTANT |
| E-mail ou téléphone déjà utilisé | Ne s'applique pas : le client ne peut pas les modifier | — |
| Échec PostgreSQL, serveur ou réseau | Erreur (code 400 par défaut) → message ou « Échec de la mise à jour. » | EXISTANT |

---

## Classification

| Statut | Notifications | Profil |
|---|---|---|
| **EXISTANT** | Lecture de la liste (`requireAuth`, `SELECT` par utilisateur) ; filtres locaux ; nombre de non lues ; « Tout marquer comme lu » (`UPDATE`) ; création automatique par `notify()` | Affichage en lecture seule depuis `AuthContext` ; changement du mot de passe avec confirmation, vérification scrypt du mot de passe actuel, nouveau hash scrypt |
| **CONCEPTUEL** | Marquage d'une seule notification ; page de détail ; temps réel (WebSocket / push) ; e-mail de notification ; indicateur de chargement et message d'erreur ; badge des non lues dans le menu | Modification du nom, de l'e-mail, du téléphone ou de la ville par le client ; invalidation des autres sessions après un changement de mot de passe (`token_version`) ; écran de changement de mot de passe pour l'administrateur |
| **À CONFIRMER** | — | — |

## Fichiers source justifiant les interactions

| Interaction | Fichier(s) |
|---|---|
| Garde et session (`ref`) | `client/src/layouts/ClientLayout.jsx`, `client/src/context/AuthContext.jsx` |
| Appels API | `client/src/api/client.js` (`fetchNotifications`, `markNotificationsRead`, `changePassword`) |
| Pages | `client/src/pages/client/NotificationsPage.jsx`, `client/src/pages/client/ProfilePage.jsx` |
| Routes et middlewares | `server/index.js` (`requireAuth`, `/api/client/notifications`, `/api/client/notifications/read`, `/api/auth/change-password`) |
| Logique | `server/bankingStore.js` (`getNotificationsByUser`, `markNotificationsRead`, `notify`, `updatePassword`) |
| Hachage | `server/auth.js` (`verifyPassword`, `hashPassword`) |
| Tables | `server/bankingSchema.js` (`notifications`, `users`) |

## Cohérence avec les diagrammes précédents

- **Diagramme 13 (session et garde)** : les deux pages sont des « pages protégées ». La garde est résumée par un `ref`. Le profil affiché est l'utilisateur chargé par `AuthProvider` (`/api/auth/me`).
- **Diagramme 05 (connexion)** : le mot de passe changé ici est celui vérifié par scrypt à la connexion.
- **Diagramme 11 (réinitialisation)** : sa phase 2 renvoie à ce changement de mot de passe depuis le profil. **Précision** : le diagramme 11 résume ce formulaire par « mot de passe actuel + nouveau ». Le formulaire comporte en réalité aussi un champ de **confirmation**, vérifié par React, comme le montre le diagramme B. Le diagramme 11 n'a pas été modifié, conformément à la consigne.
- **Diagramme 07 (synthèse)** : le compteur « Notifications (n) » de la synthèse vient de `/api/client/overview` (5 dernières notifications).
- **Diagramme 10 (gestion des utilisateurs)** : c'est l'administrateur qui peut modifier le nom, l'e-mail, le téléphone et la ville d'un utilisateur. Le client ne le peut pas, ce qui correspond à UC-PRF-03 « Modifier ses coordonnées » (CONCEPTUEL dans le diagramme 01).
- **Diagramme 02** : `Notification.marquerCommeLue()` (appliqué en pratique à toutes les notifications de l'utilisateur), `Utilisateur 1 ◆— 0..* Notification`, `Utilisateur.modifierMotDePasse(actuel, nouveau)`, `motDePasseHash`.
- **Diagrammes 01 / 01b** : UC6 « Consulter ses notifications » et UC7 « Gérer son profil » (01b) ; UC-AUT-05 / UC-AUT-06, UC-PRF-01 / UC-PRF-02 (EXISTANTS) et UC-PRF-03 (CONCEPTUEL) dans 01.

## Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici. Le contrôle par script ci-dessous ne remplace pas un rendu réel.
- **Contrôle par script** (en plus d'une relecture manuelle) :
  - un `@startuml`, un `@enduml` et un `title` par fichier ;
  - participants tous déclarés et utilisés ;
  - fragments `alt` / `opt` / `ref` équilibrés (au plus 3 niveaux d'imbrication) ;
  - activations appariées ;
  - notes et légendes fermées.
- **Application :** aucun fichier de l'application n'a été modifié, et aucun diagramme précédent n'a été modifié.
