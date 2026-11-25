# 04 — Diagrammes de séquence : Agences et Contact (Sprint 1, partie 2)

> Documents associés :
> - `04_Diagramme_Sequence_Sprint1_Partie2_Agences.puml`
> - `04_Diagramme_Sequence_Sprint1_Partie2_Contact.puml`
>
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

Les deux scénarios sont indépendants. Ils sont donc présentés dans **deux diagrammes séparés**, plus lisibles qu'un seul.

## 1. Ce que fait réellement le code

### Page Agences

| Élément | Fichier | Constat |
|---|---|---|
| Route | `client/src/App.jsx` | `/branches` → `PublicLayout` + `Branches` |
| Composant | `client/src/pages/Branches.jsx` | États `branches`, `region`, `loading`, `error`. Affiche « Chargement des agences… » puis la liste, ou « Impossible de charger les agences. » |
| Appel API | `src/api/client.js` | `fetchBranches(region)` → `GET /api/branches?region=…` |
| Backend | `server/index.js`, `server/db.js` | Route publique → `getBranches(region)`. PostgreSQL (`SELECT * FROM branches …`, avec `WHERE region = $1` si une région est choisie) **ou** données locales (`data/fallback.js`). Erreur → HTTP 500 |
| Filtrage | `Branches.jsx` | Boutons de région (« Toutes », « Grand Tunis », « Sud »…) : un clic relance l'appel API avec la région choisie |
| Informations affichées | `Branches.jsx` | Nom, adresse, ville, région, téléphone |

### Page Contact

| Élément | Fichier | Constat |
|---|---|---|
| Route | `client/src/App.jsx` | `/contact` → `PublicLayout` + `Contact` |
| Composant | `client/src/pages/Contact.jsx` | Coordonnées fixes du siège + formulaire (nom complet, e-mail, sujet, message) |
| Validation navigateur | `Contact.jsx` | Attributs HTML5 `required` sur les 4 champs et `type="email"` : le navigateur bloque l'envoi si un champ est vide ou si l'e-mail est mal formé |
| Appel API | `src/api/client.js` | `sendContact(form)` → `POST /api/contact` |
| Backend | `server/index.js` | Vérifie que les 4 champs sont présents (sinon **400** « All fields are required. »), puis appelle `saveContactMessage()` (succès **201**, erreur **500**) |
| Enregistrement | `server/db.js` | PostgreSQL : `INSERT INTO contact_messages … RETURNING id, created_at`. **En mode données locales, le message n'est enregistré nulle part** : seul un identifiant temporaire est renvoyé |
| Retour utilisateur | `Contact.jsx` | Bouton « Envoi… » pendant l'appel. Succès : « Message envoyé. Notre équipe vous répondra sous peu. » et formulaire vidé. Échec : « Échec de l'envoi. Vérifiez que le serveur API est démarré. » |
| Service de messagerie | — | **Non utilisé** : le module SMTP (`mail.js`) sert uniquement à la récupération du mot de passe |

Comme dans le diagramme 03, il n'y a **pas de contrôleur ni de service séparés**. Les routes de `index.js` et les fonctions de `db.js` sont regroupées dans un seul participant, « API Express (index.js + db.js) ».

## 2. Participants

| Participant | Agences | Contact | Remarque |
|---|---|---|---|
| Client (acteur) | ✓ | ✓ | Même nom que dans `01b` et `03` |
| Navigateur | ✓ | ✓ | Affichage ; pour Contact, il valide aussi le formulaire (HTML5) |
| Branches (pages/Branches.jsx) | ✓ | | Page Agences |
| Contact (pages/Contact.jsx) | | ✓ | Page Contact |
| API Express (index.js + db.js) | ✓ | ✓ | Même participant que dans `03` |
| PostgreSQL (atb_bank) | ✓ | ✓ | Tables `branches` et `contact_messages`, utilisées seulement si la base est connectée et que `USE_FALLBACK=false` |

Simplifications par rapport au diagramme 03 :
- le serveur Vite et le participant « App React » ne sont plus dessinés : le chargement de l'application est déjà décrit dans le 03. Le routage est résumé par le message « routeur React : afficher … », et le proxy Vite est mentionné dans le libellé des appels API ;
- aucun **service de messagerie externe** n'est dessiné, car la page Contact n'en utilise pas.

## 3. Scénario A — Consultation des agences

1. Le client ouvre `/branches`. Le routeur affiche `Branches`, qui montre d'abord « Chargement des agences… ».
2. `fetchBranches("all")` envoie `GET /api/branches?region=all`. Le backend exécute `getBranches("all")` :
   - `alt` PostgreSQL connecté → requête SQL triée par région, ville et nom ;
   - sinon → données locales.
3. `alt` **succès** : la liste s'affiche (nom, adresse, ville, région, téléphone). **Erreur** (500 ou backend injoignable) : « Impossible de charger les agences. »
4. `opt` le client clique sur une région : nouvel appel `GET /api/branches?region=<région>`, puis affichage de la liste filtrée.

Une note signale qu'**un second appel identique** (`region=all`) part au montage pour remplir les boutons de filtre.

## 4. Scénario B — Contact avec ATB

1. Le client ouvre `/contact` : coordonnées du siège et formulaire.
2. Il remplit le formulaire et clique sur « Envoyer le message ». Le **navigateur** contrôle les champs (HTML5).
   - `alt` champ vide ou e-mail mal formé → message du navigateur, envoi bloqué ;
   - formulaire valide → suite du scénario.
3. Le bouton passe à « Envoi… ». `POST /api/contact` est envoyé. Le backend vérifie la présence des 4 champs, puis appelle `saveContactMessage()` :
   - `alt` PostgreSQL connecté → `INSERT INTO contact_messages` ;
   - sinon → identifiant temporaire, message **non enregistré**.
4. `alt` **201** → message de confirmation et formulaire vidé. **400, 500 ou backend injoignable** → message d'échec (le même texte, quelle que soit la cause).

## 5. Classification

| Fonctionnalité / scénario | Agences | Contact |
|---|---|---|
| **EXISTANT** | Accès à la page ; indicateur de chargement ; chargement de la liste (PostgreSQL ou données locales) ; affichage des coordonnées et adresses ; filtrage par région ; message en cas d'erreur | Accès au formulaire ; contrôle des champs obligatoires et du format e-mail **par le navigateur** ; contrôle de présence des champs **par le serveur** (400) ; enregistrement en base ; état « Envoi… » ; message de confirmation et remise à zéro ; message d'échec |
| **CONCEPTUEL** | Message « Aucune agence disponible » (aujourd'hui, une liste vide affiche une zone vide) ; recherche par nom ou ville ; détail d'une agence (carte, horaires) | Vérification du format de l'e-mail **côté serveur** ; accusé de réception par e-mail (SMTP) ; messages d'erreur différents selon la cause |
| **À CONFIRMER** | — | Mode données locales : le message est-il censé être conservé ? Aujourd'hui, il est perdu alors que l'interface affiche « Message envoyé ». Comportement voulu pour la démo, ou anomalie ? |

Le scénario « recherche sans résultat » ne s'applique pas : il n'y a pas de recherche texte, et les boutons de région ne proposent que des régions existantes.

**Observation (code) :** sur la page Agences, le message d'erreur n'est jamais effacé (`setError('')` n'est appelé nulle part). Après un échec, la liste reste cachée, même si un clic sur une région réussit ensuite. Ce comportement n'est pas représenté dans le diagramme, mais il est utile de le signaler.

## 6. Cohérence avec les diagrammes précédents

- **Diagramme 01 (détaillé)** : Agences → UC-PUB-01 « Consulter les informations publiques » ; Contact → UC-PUB-02 « Envoyer un message de contact ».
- **Diagramme 01b (simplifié)** : Agences → UC1 « Consulter les informations publiques ». ⚠️ **`01b` ne contient pas de cas « Envoyer un message de contact »** : il faudrait l'ajouter pour que le scénario Contact ait son cas d'utilisation.
- **Diagramme 02** : les tables `branches` et `contact_messages` sont des données publiques, **hors du domaine bancaire** modélisé. Aucune classe du diagramme 02 n'intervient, et ce n'est pas une contradiction.
- **Diagramme 03** : mêmes noms de participants (Client, Navigateur, API Express, PostgreSQL), même convention de couleur, même alternative PostgreSQL / données locales.
- **Notation** : les appels HTTP sont dessinés comme des messages synchrones (requête puis réponse), comme dans le diagramme 03. Côté React, ils sont pourtant asynchrones (promesses axios) : l'interface reste utilisable pendant l'attente.

## 7. Vérification

Syntaxe relue à la main et contrôlée par script, sans moteur de rendu :
- un `@startuml` et un `@enduml` par fichier ;
- tous les participants sont déclarés et utilisés ;
- les fragments `alt` / `opt` sont équilibrés (au plus 2 niveaux d'imbrication) ;
- activations et désactivations appariées ;
- notes et légendes fermées.
