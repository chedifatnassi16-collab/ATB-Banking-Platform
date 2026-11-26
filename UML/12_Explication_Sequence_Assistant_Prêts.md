# 12 — Diagramme de séquence : Assistant prêts (Sprint 5, partie 2)

> Document associé : `12_Diagramme_Sequence_Sprint5_Partie2_Assistant_Prêts.puml`
> Version 1.0 — 24/11/2026 — version **simplifiée**, établie à partir du code du dépôt `chedy-atb`. Périmètre : ATB Web uniquement.

## 1. Fonctionnement réel

### Frontend — `client/src/pages/client/LoansPage.jsx` (route `/client/prets`)

| Élément | Constat |
|---|---|
| Emplacement | Section « Assistant » de la page Prêts, à côté des offres, du simulateur et du formulaire de demande |
| Accueil | Message de bienvenue + 5 questions suggérées (« Quelle différence entre Sakan, Mounassib et personnel ? », etc.) |
| Saisie | Champ « Ou écrivez votre question… » + bouton d'envoi, ou clic sur une suggestion |
| Validation | Texte vide (après `trim`) ou réponse déjà en cours → envoi ignoré. Bouton désactivé dans ces deux cas |
| Chargement | Bulle « Assistant écrit… », saisie désactivée pendant l'attente |
| Affichage | Bulles client / assistant, étiquette **« API »** ou **« Local »** selon la source de la réponse, nouvelles suggestions après chaque réponse |
| Erreur | Toute erreur d'appel → « Assistant indisponible. Réessayez ou choisissez une suggestion. » |
| Historique | **Uniquement dans l'état React** (perdu au rechargement de la page) ; envoyé en entier à chaque question |
| Appel | `askLoanAssistant({ message, history })` → `POST /api/client/loan-assistant` |

### Backend — `server/index.js` + `server/loanAssistant.js`

| Élément | Constat |
|---|---|
| Route | `POST /api/client/loan-assistant`, protégée par **`requireAuth`** seulement (pas `requireClient`). Exception → 500 |
| Message vide | Pas d'appel à l'IA : réponse d'invitation + 3 suggestions |
| Prompt système | « Assistant Prêts ATB », réponses en **français**, **3 à 6 phrases**. Produits : **Crédit Sakan** (habitat, taux indicatif ~7,5 %), **Crédit Mounassib** (rentrée scolaire / universitaire), **Crédit personnel**. Conseils généraux : capacité de remboursement, documents (CIN, justificatifs de revenus, RIB). **Ne jamais promettre une acceptation automatique.** **Recentrer poliment** si la question ne concerne pas les prêts |
| Contexte | Les **6 derniers messages** de l'historique |
| Fournisseur IA | **OVH AI Endpoints**, API compatible « chat/completions », appelée par **`fetch`** (aucun SDK). Deux modèles essayés dans l'ordre : **Meta-Llama-3_3-70B-Instruct**, puis **Mistral-7B-Instruct-v0.3**. Paramètres : 280 jetons max., température 0,4, **délai de 4,5 s** par modèle (`AbortController`) |
| Clé API | **Aucune** : le code n'envoie pas d'en-tête d'authentification et `loanAssistant.js` ne lit aucune variable d'environnement. Aucune clé ne peut donc être exposée côté React |
| Repli (fallback) | Si les deux modèles échouent (erreur HTTP, délai dépassé, réponse vide) → `localLoanReply()` : détection du sujet par **mots-clés** (`detectTopic`), puis **réponse prédéfinie** (comparaison des crédits, Sakan, Mounassib, personnel, taux, mensualité, documents, démarche, salutation) ; sinon, message par défaut qui **recentre sur les prêts** |
| Suggestions | Questions de relance selon le sujet détecté, dans les deux modes |
| Réponse | `{ reply, source: "api" \| "local", suggestions }` |
| Base de données | **Aucune lecture ni écriture** : les conversations ne sont pas enregistrées |

## 2. Fournisseur IA et mécanisme d'appel

- **Fournisseur** : OVH AI Endpoints (points d'accès `…ai.cloud.ovh.net/v1/chat/completions`). **Ni OpenAI, ni Anthropic, ni Gemini.**
- **Mécanisme** : requête HTTP `POST` avec `fetch` natif de Node.js, au format « messages » (système + historique + question), avec un délai maximal.
- **Intégration vs fonctionnement réel** : l'**intégration** est bien présente dans le code (EXISTANT). En revanche, le fait que ces points d'accès **acceptent des requêtes sans clé** n'est **pas vérifiable** depuis le code (**À CONFIRMER**). S'ils les refusent, l'assistant fonctionne entièrement en **mode local**, et l'étiquette « Local » s'affiche alors sous chaque réponse : c'est le moyen de le constater.
- Aucun secret n'a été lu ni n'apparaît dans les livrables. Le fichier `.env` n'a pas été ouvert : `loanAssistant.js` ne l'utilise pas.

## 3. Limitation au domaine des prêts

| Mécanisme | Statut |
|---|---|
| Consigne dans le **prompt système** : « Si la question n'est pas liée aux prêts, recentre poliment » | EXISTANT (consigne donnée au modèle, donc **non garantie**) |
| **Mode local** : seules des réponses sur les prêts existent ; une question hors sujet reçoit le message par défaut, qui recentre | EXISTANT |
| Suggestions orientées vers les prêts | EXISTANT |
| **Filtre préalable** côté serveur qui refuse une question hors sujet **avant** l'appel au modèle | **CONCEPTUEL** (absent) |

Il n'y a donc **pas de participant « vérification du domaine »** séparé : la limitation est faite par le prompt, ou par la logique locale.

## 4. Participants

| Participant | Justification |
|---|---|
| Client | Utilisateur de l'espace client |
| Navigateur | Affichage |
| Assistant prêts (LoansPage.jsx) | Interface de discussion, état de l'historique |
| API Express (index.js + loanAssistant.js) | Route + service de l'assistant (pas de contrôleur ni de service en classes, comme dans les diagrammes précédents) |
| Fournisseur IA externe (OVH AI Endpoints) | Service externe réellement appelé |
| ~~PostgreSQL~~ | **Non représenté** : aucune opération de base de données |

## 5. Principales interactions

1. Le client ouvre la page Prêts : message d'accueil et suggestions.
2. Il écrit une question ou clique sur une suggestion. `alt` texte vide ou réponse déjà en cours → envoi ignoré.
3. Bulle « Assistant écrit… », puis `POST /api/client/loan-assistant` avec le jeton.
4. `alt` jeton refusé, erreur serveur ou réseau → « Assistant indisponible… ». Sinon, préparation du prompt et des 6 derniers messages.
5. `loop` sur les deux modèles : appel `fetch` (délai de 4,5 s).
   - `alt` réponse obtenue → arrêt ;
   - échec → modèle suivant.
6. `alt` réponse IA → `source: "api"` ; les deux modèles ont échoué → **réponse locale** par mots-clés, `source: "local"`.
7. Affichage de la réponse, avec l'étiquette API / Local et de nouvelles suggestions.

## 6. Scénarios alternatifs

| Scénario | Comportement réel | Statut |
|---|---|---|
| **A. Question hors domaine** | Mode API : le modèle reçoit la consigne de recentrer (sans garantie). Mode local : message par défaut qui recentre | EXISTANT (filtre préalable : CONCEPTUEL) |
| **B. Message vide** | Bloqué par React ; le serveur renvoie aussi une invitation s'il en reçoit un | EXISTANT |
| B. Message trop long | **Aucune limite** de longueur | CONCEPTUEL |
| **C. Clé API absente / mal configurée** | Ne s'applique pas tel quel : aucune clé n'est utilisée. Si le fournisseur exige une clé, l'appel échoue et le mode local prend le relais | À CONFIRMER |
| C. Fournisseur indisponible, erreur d'authentification, quota, limite de requêtes | Toute réponse non 200 → modèle suivant, puis mode local. Aucune gestion spécifique des quotas | EXISTANT (repli générique) |
| C. Délai dépassé | Interruption après 4,5 s par modèle (environ 9 s au pire), puis mode local | EXISTANT |
| **D. Utilisateur non authentifié** | 401 (`requireAuth`), puis « Assistant indisponible » côté React | EXISTANT |
| D. Erreur backend / réseau | 500 ou erreur réseau → « Assistant indisponible » | EXISTANT |
| D. Échec de sauvegarde de la conversation | Ne s'applique pas : il n'y a pas de sauvegarde | — |

## 7. Classification

| Statut | Éléments |
|---|---|
| **EXISTANT** | Interface de discussion, suggestions, indicateur « Assistant écrit… », message d'erreur, étiquette API / Local ; route protégée par `requireAuth` ; prompt système limité aux prêts ATB, en français, sans promesse d'acceptation ; 6 derniers messages en contexte ; appel `fetch` vers OVH AI Endpoints avec repli entre deux modèles et délai maximal ; réponse locale par mots-clés en secours ; suggestions de relance |
| **CONCEPTUEL** | Filtre de domaine **avant** l'appel au modèle ; limite de longueur des messages ; **enregistrement des conversations** en base (utilisateur, dates, historique) ; gestion des quotas et limitation du nombre de requêtes ; clé API gardée côté serveur (`.env`) ; réponses personnalisées à partir des données du client (revenus, encours) pour évaluer l'éligibilité ; calcul exact des mensualités par l'assistant |
| **À CONFIRMER** | Fonctionnement réel des points d'accès OVH **sans clé** : réponses « API » effectivement obtenues, ou repli permanent sur le mode « Local » |

## 8. Sécurité et fiabilité

- **Clé API** : aucune n'est utilisée, donc aucune n'est exposée, ni dans React ni ailleurs. Si une clé devient nécessaire, elle devra rester côté serveur (`.env`), à l'image de `TOKEN_SECRET` ou des paramètres SMTP.
- **Accès** : réservé aux utilisateurs connectés (`requireAuth`), mais **pas limité aux clients**. Un administrateur peut aussi l'appeler, même si l'interface n'existe que dans l'espace client.
- **Données transmises au fournisseur** : la question et les 6 derniers messages, envoyés à un **service externe**. Aucune donnée bancaire du client n'est ajoutée automatiquement, mais le client peut en saisir lui-même dans sa question.
- **Fiabilité** : délai maximal par modèle, repli sur un second modèle, puis sur des réponses locales. L'assistant répond donc toujours, au pire en mode local.
- **Pas de décision de crédit** : le prompt interdit de promettre une acceptation, et les réponses locales rappellent qu'« un conseiller étudiera le dossier (aucune acceptation automatique) ». L'assistant **informe**. La demande réelle passe par le formulaire « Demander un prêt » (`loan_requests`, diagramme 02), et aucune décision n'est automatisée.

## 9. Cohérence avec les diagrammes précédents

- **01b** : UC15 « Interroger l'assistant IA crédits » `«include»` SRV2 « Générer une réponse IA (assistant crédits) », considéré comme un service du serveur. Ici, ce service (`loanAssistant.js`) est regroupé avec l'API, et le **fournisseur externe** qu'il appelle est dessiné à part. UC14 « Simuler un crédit » est un calcul fait dans le navigateur, sur la même page, et n'apparaît pas dans ce diagramme.
- **01 (détaillé)** : UC-IA-01 (EXISTANT) et ses spécialisations. UC-IA-02 (produits, taux, durées) et UC-IA-03 (documents) correspondent aux sujets `compare` / `sakan` / `mounassib` / `personnel` / `taux` / `docs`. UC-IA-04 « Estimer ses mensualités » reste **à confirmer** (la réponse locale renvoie au simulateur sans calculer). UC-IA-05 « Évaluer son éligibilité » reste **conceptuel** (aucune donnée du client utilisée). Les statuts sont identiques.
- **02** : `AssistantIACredit «service»` avec `repondre(message, historique)`, et la dépendance `Client ⇢ AssistantIACredit`. Aucune classe de conversation ni de message n'existe, comme dans le code (pas de persistance).
- **05 / 07** : même jeton Bearer et même `requireAuth`. **03 à 11** : même convention de couleur.

## 10. Vérification

- **Rendu non testé :** aucun moteur PlantUML n'est installé ici. Le contrôle par script ci-dessous ne remplace pas un rendu réel.
- **Contrôle par script** (en plus d'une relecture manuelle) :
  - un `@startuml`, un `@enduml` et un `title` ;
  - 5 participants déclarés et utilisés (aucun PostgreSQL) ;
  - 5 fragments (`alt`, `loop`) équilibrés, au plus 4 niveaux d'imbrication ;
  - activations appariées ;
  - notes et légende fermées ;
  - aucune clé ni secret.
- **Application :** aucun fichier de l'application n'a été modifié. Le fichier `.env` n'a été ni ouvert ni modifié.
