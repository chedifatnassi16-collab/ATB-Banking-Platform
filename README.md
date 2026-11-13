# ATB — Arab Tunisian Bank (PFE)

Site web de démonstration pour **Arab Tunisian Bank (ATB)** Tunisie.

## Stack

- **Frontend:** React + Vite + CSS + Recharts
- **Backend:** Node.js + Express
- **Base de données:** PostgreSQL (avec fallback mémoire si Postgres n’est pas dispo)

## Démarrage rapide (sans PostgreSQL)

Le serveur utilise des données locales par défaut (`USE_FALLBACK=true`).

### 1. Backend

```bash
cd server
npm install
npm run dev
```

API : http://localhost:5000

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

App : http://localhost:5173

## Avec PostgreSQL

1. Créez la base et les tables :

```bash
psql -U postgres -f server/schema.sql
```

Ou créez manuellement la base `atb_bank`, puis :

```bash
cd server
```

2. Configurez `server/.env` :

```env
PORT=5000
DATABASE_URL=postgresql://postgres:VOTRE_MOT_DE_PASSE@localhost:5432/atb_bank
USE_FALLBACK=false
```

3. Seed des données ATB :

```bash
npm run seed
npm run dev
```

## Comptes démo (Gmail)

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Client | `amine.client.atb@gmail.com` | `Client@2026` |
| Admin | `admin.atb.tunisie@gmail.com` | `Admin@2026` |

### Mot de passe oublié

Page `/forgot-password` : génère un nouveau mot de passe et l’envoie par email.
Sans SMTP Gmail configuré, un aperçu Ethereal est renvoyé (`previewUrl`).

Pour un vrai envoi Gmail, renseignez dans `server/.env` :
`SMTP_USER`, `SMTP_PASS` (mot de passe d’application Google).

## Pages

| Route | Contenu |
|-------|---------|
| `/` | Accueil & présentation ATB |
| `/about` | Histoire & chiffres clés |
| `/services` | Offre bancaire |
| `/dashboard` | Graphiques publics |
| `/branches` | Réseau d’agences |
| `/contact` | Formulaire de contact |
| `/login` | Connexion client / admin |
| `/client/*` | Espace client (compte, carte, virements, prêts…) |
| `/admin/*` | Dashboard admin + règles d’association |

## API

- `GET /api/bank`
- `GET /api/stats`
- `GET /api/stats/deposits?year=2025`
- `GET /api/services`
- `GET /api/branches?region=all`
- `POST /api/contact`

## Notes

Les indicateurs financiers sont **illustratifs** (inspirés de publications publiques ATB) pour le projet pédagogique.
