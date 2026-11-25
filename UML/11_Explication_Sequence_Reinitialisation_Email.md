# 11 — Diagramme de séquence : Réinitialisation par e-mail (Sprint 5, partie 1)

> Document associé : `11_Diagramme_Sequence_Sprint5_Partie1_Reinitialisation_Email.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

## 1. Fonctionnement réel

**Le mécanisme réel n'est pas un lien de réinitialisation.** Le serveur génère un **mot de passe temporaire**, **remplace immédiatement** le mot de passe de l'utilisateur, puis le lui envoie par e-mail. L'utilisateur se connecte avec ce mot de passe et peut ensuite le changer depuis son profil.

| Élément | Fichier | Constat |
|---|---|---|
| Lien d'accès | `Login.jsx`, `EspaceBancaire.jsx` | Lien « Mot de passe oublié ? » vers `/forgot-password` |
| Page | `client/src/pages/ForgotPassword.jsx` | Un seul champ : e-mail (`type="email"`, `required`). Bouton « Envoyer le nouveau mot de passe ». Affiche le message reçu, **le mot de passe temporaire** (mode démo) et un lien « Ouvrir l'email envoyé (aperçu) ». En cas d'erreur : message du serveur ou « Impossible d'envoyer l'email. » |
| Route | `server/index.js` → `POST /api/auth/forgot-password` | E-mail absent → 400. E-mail inconnu → 200 « Si ce compte existe… ». E-mail connu → génération, envoi, puis 200 avec `message`, `email`, `previewUrl`, `mode` et **`demoTempPassword`** |
| Génération | `bankingStore.js` → `createPasswordReset()` | Mot de passe temporaire `ATB-XXXXXX-26` produit avec **`Math.random()`** (pas un générateur cryptographique). `UPDATE users SET password_hash = scrypt(temporaire)` **avant** l'envoi. Un jeton `reset-<id>-<horodatage>` est rangé dans une `Map` en **mémoire** (30 min), mais n'est **jamais envoyé** |
| Envoi | `server/mail.js` (**Nodemailer**) | SMTP Gmail si `SMTP_USER` et `SMTP_PASS` sont définis ; sinon compte de test **Ethereal** (l'e-mail est capturé et consultable via `previewUrl`, mais **pas remis** au vrai destinataire). Contenu : mot de passe temporaire + lien vers `/login` |
| Changement ensuite | `ProfilePage.jsx` → `POST /api/auth/change-password` (`requireAuth`) | Vérifie le mot de passe actuel (scrypt), exige ≥ 6 caractères, puis enregistre le nouveau hash |
| Route inutilisée | `POST /api/auth/reset-password` → `resetPasswordWithToken()` | Vérifie le jeton en mémoire (expiration 30 min, supprimé après usage), puis met à jour le mot de passe. **Aucun écran ne l'appelle et le jeton n'est jamais transmis à l'utilisateur** |
| Base de données | table `users` | Seuls `email` et `password_hash` interviennent. **Aucune colonne** de jeton, d'expiration ou d'utilisation |

### L'envoi d'e-mails est-il opérationnel ?

**Oui, techniquement** : Nodemailer est bien utilisé et l'envoi a lieu.
- **Avec** `SMTP_USER` / `SMTP_PASS` (mot de passe d'application Gmail) dans `server/.env` → **envoi réel** par Gmail.
- **Sans** cette configuration (cas par défaut, `server/.env.example`) → envoi vers la **boîte de test Ethereal** : rien n'arrive dans la vraie boîte, l'e-mail n'est visible que via le lien d'aperçu.

Le diagramme montre donc l'envoi comme EXISTANT. Le fait qu'il atteigne réellement le destinataire dépend de la configuration, d'où une note **À CONFIRMER**.

### Mécanisme de jeton ou de code

- **Utilisé en pratique** : aucun jeton ni code. C'est un **mot de passe temporaire** qui remplace l'ancien.
- **Présent mais inutilisé** : un jeton en mémoire (30 min, à usage unique) et la route `/api/auth/reset-password`. Ce jeton est prévisible (identifiant + horodatage), il est perdu au redémarrage du serveur et il n'est jamais envoyé. Ce reste de code est signalé **À CONFIRMER**.

## 2. Participants

| Participant | Justification |
|---|---|
| Utilisateur (client / admin) | Tout compte peut demander un nouveau mot de passe (UC5 « Récupérer son mot de passe » est associé aux deux acteurs dans `01b`) |
| Navigateur | Contrôle HTML5, affichage |
| Mot de passe oublié (ForgotPassword.jsx) | Formulaire et affichage du résultat |
| API Express (index.js + bankingStore.js) | Route et fonction `createPasswordReset()` ; pas de contrôleur ni de service séparés |
| Service e-mail (mail.js + Nodemailer) | **Existe réellement** : correspond au service interne « Envoyer un e-mail (service SMTP) » de `01b` |
| PostgreSQL | Table `users` |

La page Profil (changement de mot de passe) n'est pas un participant à part : l'appel est dessiné depuis le Navigateur, pour ne pas alourdir le diagramme.

## 3. Principales interactions

**Phase 1 — demande**
1. L'utilisateur clique « Mot de passe oublié ? », saisit son e-mail ; le navigateur vérifie le format.
2. `POST /api/auth/forgot-password`. Le serveur cherche l'e-mail dans `users`.
3. `alt` :
   - **e-mail inconnu** → message générique « Si ce compte existe… » ;
   - **e-mail connu** → mot de passe temporaire, hash enregistré, appel au service e-mail.
4. `alt` envoi : **réussi** → 200 avec l'aperçu et le mot de passe (démo) ; **échec SMTP** → 500, alors que **le mot de passe a déjà été remplacé**.
5. La page affiche le message, le mot de passe temporaire et le lien d'aperçu, ou bien l'erreur.

**Phase 2 — utilisation**
1. `ref` : connexion avec le mot de passe temporaire (diagramme 05), puis redirection selon le rôle (diagramme 09).
2. `opt` (client) : changement du mot de passe depuis le profil.
   - `alt` mot de passe actuel faux ou nouveau trop court → 400 ;
   - sinon, le nouveau hash est enregistré.

## 4. Scénarios alternatifs

| Scénario | Comportement réel | Statut |
|---|---|---|
| E-mail manquant | Navigateur (HTML5) ; serveur → 400 « Email requis. » | EXISTANT |
| Format d'e-mail invalide | Navigateur seulement (pas de contrôle de format côté serveur) | EXISTANT |
| E-mail inconnu | 200 avec un message générique. **Mais** la réponse est **différente** pour un e-mail connu (autre message + adresse + aperçu) : on peut donc deviner si un compte existe. Le commentaire du code le reconnaît | EXISTANT |
| Échec de l'envoi | 500 avec message ; le mot de passe a déjà été remplacé, et l'utilisateur ne peut plus se connecter avec l'ancien ni avec le nouveau, qu'il n'a pas reçu (sauf à lire la réponse de l'API) | EXISTANT (défaut) |
| Jeton invalide / expiré / déjà utilisé | Géré par `/api/auth/reset-password`, **mais cette route n'est jamais appelée** | À CONFIRMER |
| Nouveau mot de passe non conforme | Changement depuis le profil : < 6 caractères → 400 | EXISTANT |
| Confirmation différente | Il n'y a pas de champ de confirmation | CONCEPTUEL |
| Mot de passe actuel incorrect (profil) | 400 « Mot de passe actuel incorrect. » | EXISTANT |
| Erreur PostgreSQL / serveur / réseau | 500 (route `forgot-password`) ou 400 (`change-password`, code par défaut) ; message affiché | EXISTANT |

## 5. Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Lien « Mot de passe oublié ? » ; formulaire e-mail avec contrôle HTML5 ; recherche de l'utilisateur ; message générique si l'e-mail est inconnu ; mot de passe temporaire haché avec scrypt et enregistré ; envoi par Nodemailer (Gmail SMTP ou Ethereal) ; réponse avec aperçu ; connexion avec le mot de passe temporaire ; changement du mot de passe depuis le profil (client) |
| **CONCEPTUEL** | Lien de réinitialisation **à usage unique** (jeton aléatoire cryptographique, **empreinte** stockée en base avec expiration et statut d'utilisation) ; formulaire « nouveau mot de passe + confirmation » ; limitation des demandes répétées ; **réponse identique** que l'e-mail existe ou non ; ne pas remplacer le mot de passe avant que l'utilisateur ait confirmé ; écran de changement de mot de passe pour l'administrateur |
| **À CONFIRMER** | Route `/api/auth/reset-password` et jeton en mémoire : code inutilisé ou prévu pour plus tard ? Remise réelle des e-mails : dépend de la configuration SMTP (sinon Ethereal, sans remise réelle) |

## 6. Sécurité

| Point | Constat |
|---|---|
| Hachage | ✅ Mot de passe temporaire et nouveau mot de passe hachés avec **scrypt** + sel |
| Génération | ⚠️ `Math.random()` n'est pas un générateur sûr. Le format `ATB-XXXXXX-26` donne 6 caractères aléatoires |
| Mot de passe dans la réponse API | ⚠️ `demoTempPassword` est **renvoyé dans la réponse** et **affiché à l'écran** (aide de démonstration indiquée dans le code). N'importe qui connaissant une adresse peut donc obtenir un mot de passe valide pour ce compte. **À retirer absolument hors démonstration** |
| Remplacement immédiat | ⚠️ Toute personne qui connaît une adresse peut **changer le mot de passe** d'un compte, client ou administrateur, et bloquer son propriétaire |
| Découverte des comptes | ⚠️ Réponse différente pour un e-mail connu ou inconnu |
| Demandes répétées | ❌ Aucune limitation |
| Durée de validité | Mot de passe temporaire : **aucune expiration** (c'est un vrai mot de passe). Jeton inutilisé : 30 min |
| Sessions existantes | Le remplacement du mot de passe n'incrémente pas `token_version` : les sessions déjà ouvertes restent valides |
| Diagramme | Aucun vrai mot de passe, jeton, adresse ni secret n'y figure. Le **format** `ATB-XXXXXX-26` est un gabarit |
| Code de la page | ⚠️ `ForgotPassword.jsx` pré-remplit le champ avec une adresse qui semble personnelle (non reproduite ici). À retirer avant une mise en ligne ou une capture d'écran |

## 7. Cohérence avec les diagrammes précédents

- **Diagramme 05 (connexion)** : même vérification scrypt. Le mot de passe temporaire est un mot de passe normal, utilisé via `POST /api/auth/login` (résumé ici par un `ref`). Le lien « Mot de passe oublié ? » est bien sur les pages `Login.jsx` et `EspaceBancaire.jsx` décrites en 05.
- **Diagramme 09 (accès administrateur)** : l'administrateur utilise la même procédure, puis il est redirigé vers `/admin`. Il n'a pas d'écran pour changer son mot de passe (la page Profil est réservée aux clients), alors que la route `/api/auth/change-password` le lui permettrait.
- **Diagramme 01b** : UC5 « Récupérer son mot de passe » `«include»` SRV1 « Envoyer un e-mail (service SMTP) », associé aux deux acteurs. C'est exactement ce que montre le diagramme. UC7 « Gérer son profil » couvre le changement de mot de passe. **Diagramme 01** : UC-AUT-04 (+ acteur secondaire Service de messagerie) et UC-PRF-02.
- **Diagramme 02** : `Utilisateur.reinitialiserMotDePasse(email)`, `modifierMotDePasse(actuel, nouveau)` et l'attribut `motDePasseHash`. La classe ne contient aucun attribut de jeton, ce qui est conforme au code.
- **Diagrammes 03 à 10** : même convention de couleur et mêmes noms de participants.

## 8. Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici. Le contrôle par script ci-dessous ne remplace pas un rendu réel.
- **Contrôle par script** (en plus d'une relecture manuelle) :
  - un `@startuml`, un `@enduml` et un `title` ;
  - 2 séparateurs de phase ;
  - 6 participants déclarés et utilisés ;
  - 6 fragments (`alt`, `opt`) + 1 `ref`, équilibrés, au plus 3 niveaux d'imbrication ;
  - activations appariées ;
  - notes et légende fermées ;
  - aucune donnée personnelle ni secret (seul le gabarit `ATB-XXXXXX-26` apparaît).
- **Application :** aucun fichier de l'application n'a été modifié.
