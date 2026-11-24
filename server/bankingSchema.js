// Schéma PostgreSQL de la partie bancaire + import initial des données de
// démonstration (data/banking.js) lorsque les tables sont vides.
import { users, accounts, cards, transactions, loans, notifications } from './data/banking.js';
import { financialStats, depositBreakdown, services, branches } from './data/fallback.js';
import { hashPassword } from './auth.js';

export const BANKING_DDL = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(10) NOT NULL CHECK (role IN ('client', 'admin')),
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(40) DEFAULT '',
  city VARCHAR(80) DEFAULT '',
  token_version INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_type VARCHAR(40) NOT NULL,
  account_number VARCHAR(30) NOT NULL UNIQUE,
  rib VARCHAR(30) NOT NULL UNIQUE,
  balance NUMERIC(14, 3) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'TND',
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS accounts_user_idx ON accounts(user_id);

CREATE TABLE IF NOT EXISTS cards (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INT REFERENCES accounts(id) ON DELETE CASCADE,
  label VARCHAR(60) NOT NULL,
  number_masked VARCHAR(30) NOT NULL,
  expiry VARCHAR(5) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'bloquee')),
  type VARCHAR(20) NOT NULL DEFAULT 'Débit',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INT REFERENCES accounts(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL,
  label VARCHAR(80) NOT NULL,
  description TEXT DEFAULT '',
  amount NUMERIC(14, 3) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loans (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product VARCHAR(80) NOT NULL,
  amount NUMERIC(14, 3) NOT NULL,
  remaining NUMERIC(14, 3) NOT NULL,
  rate NUMERIC(5, 2) NOT NULL,
  status VARCHAR(20) NOT NULL,
  next_payment DATE
);

CREATE TABLE IF NOT EXISTS loan_requests (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product VARCHAR(80) NOT NULL,
  amount NUMERIC(14, 3) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'en_attente',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(30) DEFAULT 'info',
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications(user_id);

-- 1. Demandes de blocage / déblocage de carte
CREATE TABLE IF NOT EXISTS card_requests (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id INT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  action VARCHAR(10) NOT NULL CHECK (action IN ('block', 'unblock')),
  reason TEXT DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'en_attente'
    CHECK (status IN ('en_attente', 'approuvee', 'refusee')),
  admin_id INT REFERENCES users(id) ON DELETE SET NULL,
  decision_reason TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS card_requests_one_pending
  ON card_requests(card_id) WHERE status = 'en_attente';

-- 2. Demandes d'ouverture de compte Courant + carte
CREATE TABLE IF NOT EXISTS account_requests (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  savings_account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
  card_type VARCHAR(60) NOT NULL,
  profession VARCHAR(120) NOT NULL,
  monthly_income NUMERIC(14, 3) NOT NULL,
  address TEXT NOT NULL,
  purpose TEXT DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'en_attente'
    CHECK (status IN ('en_attente', 'approuvee', 'refusee')),
  admin_id INT REFERENCES users(id) ON DELETE SET NULL,
  decision_reason TEXT,
  decided_at TIMESTAMPTZ,
  created_account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
  created_card_id INT REFERENCES cards(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS account_requests_one_pending
  ON account_requests(user_id) WHERE status = 'en_attente';

-- 3. Virements soumis à validation
CREATE TABLE IF NOT EXISTS transfer_requests (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_account_id INT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  beneficiary_name VARCHAR(120) NOT NULL,
  beneficiary_rib VARCHAR(30) NOT NULL,
  amount NUMERIC(14, 3) NOT NULL CHECK (amount > 0),
  motif TEXT DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'en_attente'
    CHECK (status IN ('en_attente', 'executee', 'refusee')),
  admin_id INT REFERENCES users(id) ON DELETE SET NULL,
  decision_reason TEXT,
  decided_at TIMESTAMPTZ,
  debit_transaction_id INT REFERENCES transactions(id) ON DELETE SET NULL,
  credit_transaction_id INT REFERENCES transactions(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS transfer_requests_status_idx ON transfer_requests(status);
`;

export const STATS_DDL = `
CREATE TABLE IF NOT EXISTS financial_stats (
  id SERIAL PRIMARY KEY,
  year INT NOT NULL UNIQUE,
  deposits_mdt NUMERIC(12, 2) NOT NULL,
  loans_mdt NUMERIC(12, 2) NOT NULL,
  revenue_mdt NUMERIC(12, 2) NOT NULL,
  net_result_mdt NUMERIC(12, 2) NOT NULL,
  total_assets_mdt NUMERIC(12, 2) NOT NULL,
  employees INT NOT NULL,
  branches INT NOT NULL
);
CREATE TABLE IF NOT EXISTS deposit_breakdown (
  id SERIAL PRIMARY KEY,
  year INT NOT NULL,
  category VARCHAR(50) NOT NULL,
  amount_mdt NUMERIC(12, 2) NOT NULL
);
CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(60) NOT NULL,
  icon VARCHAR(40) NOT NULL
);
CREATE TABLE IF NOT EXISTS branches (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  city VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  phone VARCHAR(40),
  region VARCHAR(60) NOT NULL
);
CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

async function resetSequence(client, table) {
  await client.query(
    `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`
  );
}

/** Importe les données de démonstration si la table users est vide. */
export async function seedBankingIfEmpty(client) {
  const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM users');
  if (rows[0].n > 0) return false;

  for (const u of users) {
    await client.query(
      `INSERT INTO users (id, email, password_hash, role, full_name, phone, city)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [u.id, u.email.toLowerCase(), hashPassword(u.password), u.role, u.full_name, u.phone, u.city]
    );
  }

  const accountByUser = new Map();
  for (const a of accounts) {
    await client.query(
      `INSERT INTO accounts (id, user_id, account_type, account_number, rib, balance, currency)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [a.id, a.user_id, a.account_type, a.account_number, a.rib, a.balance, a.currency]
    );
    accountByUser.set(a.user_id, a.id);
  }

  for (const c of cards) {
    await client.query(
      `INSERT INTO cards (id, user_id, account_id, label, number_masked, expiry, status, type)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [c.id, c.user_id, accountByUser.get(c.user_id) || null, c.label, c.number_masked, c.expiry, c.status, c.type]
    );
  }

  for (const t of transactions) {
    await client.query(
      `INSERT INTO transactions (id, user_id, account_id, type, label, description, amount, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [t.id, t.user_id, accountByUser.get(t.user_id) || null, t.type, t.label, t.description, t.amount, t.created_at]
    );
  }

  for (const l of loans) {
    await client.query(
      `INSERT INTO loans (id, user_id, product, amount, remaining, rate, status, next_payment)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [l.id, l.user_id, l.product, l.amount, l.remaining, l.rate, l.status, l.next_payment]
    );
  }

  for (const n of notifications) {
    await client.query(
      `INSERT INTO notifications (id, user_id, title, message, read, created_at)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [n.id, n.user_id, n.title, n.message, n.read, n.created_at]
    );
  }

  for (const table of ['users', 'accounts', 'cards', 'transactions', 'loans', 'notifications']) {
    await resetSequence(client, table);
  }
  return true;
}

/** Remplit les tables statistiques (comme seed.js) si elles sont vides. */
export async function seedStatsIfEmpty(client) {
  const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM financial_stats');
  if (rows[0].n > 0) return false;

  for (const r of financialStats) {
    await client.query(
      `INSERT INTO financial_stats
       (year, deposits_mdt, loans_mdt, revenue_mdt, net_result_mdt, total_assets_mdt, employees, branches)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [r.year, r.deposits_mdt, r.loans_mdt, r.revenue_mdt, r.net_result_mdt, r.total_assets_mdt, r.employees, r.branches]
    );
  }
  for (const r of depositBreakdown) {
    await client.query(
      'INSERT INTO deposit_breakdown (year, category, amount_mdt) VALUES ($1,$2,$3)',
      [r.year, r.category, r.amount_mdt]
    );
  }
  const { rows: s } = await client.query('SELECT COUNT(*)::int AS n FROM services');
  if (s[0].n === 0) {
    for (const r of services) {
      await client.query(
        'INSERT INTO services (title, description, category, icon) VALUES ($1,$2,$3,$4)',
        [r.title, r.description, r.category, r.icon]
      );
    }
  }
  const { rows: b } = await client.query('SELECT COUNT(*)::int AS n FROM branches');
  if (b[0].n === 0) {
    for (const r of branches) {
      await client.query(
        'INSERT INTO branches (name, city, address, phone, region) VALUES ($1,$2,$3,$4,$5)',
        [r.name, r.city, r.address, r.phone, r.region]
      );
    }
  }
  return true;
}
