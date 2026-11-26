import pg from 'pg';
import dotenv from 'dotenv';
import {
  financialStats,
  depositBreakdown,
  services,
  branches,
  bankInfo,
} from './data/fallback.js';
import {
  BANKING_DDL,
  STATS_DDL,
  seedBankingIfEmpty,
  seedStatsIfEmpty,
} from './bankingSchema.js';

dotenv.config();

const { Pool } = pg;
// Les montants NUMERIC sont renvoyés en nombres JS.
pg.types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));

const useFallback = process.env.USE_FALLBACK !== 'false';
const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/atb_bank';

let pool = null;
let dbReady = false; // statistiques publiques servies par PostgreSQL
let bankingReady = false; // partie bancaire (obligatoirement PostgreSQL)

/** Crée la base (ex. atb_bank) si elle n'existe pas encore. */
async function ensureDatabase() {
  const url = new URL(connectionString);
  const dbName = decodeURIComponent(url.pathname.replace(/^\//, '')) || 'atb_bank';
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) throw new Error(`Nom de base invalide : ${dbName}`);
  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (rowCount === 0) {
      await admin.query(`CREATE DATABASE ${dbName}`);
      console.log(`Base PostgreSQL « ${dbName} » créée.`);
    }
  } finally {
    await admin.end();
  }
}

export async function initDb() {
  try {
    try {
      await ensureDatabase();
    } catch (err) {
      // Hébergeurs managés (Neon, Render…) : la base existe déjà et la connexion
      // à « postgres » peut être refusée. On continue avec DATABASE_URL tel quel.
      console.warn('Création automatique de la base ignorée :', err.message);
    }
    pool = new Pool({ connectionString });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(BANKING_DDL);
      await client.query(STATS_DDL);
      const seeded = await seedBankingIfEmpty(client);
      const statsSeeded = await seedStatsIfEmpty(client);
      await client.query('COMMIT');
      if (seeded) console.log('Données bancaires de démonstration importées dans PostgreSQL.');
      if (statsSeeded) console.log('Statistiques importées dans PostgreSQL.');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    bankingReady = true;
    dbReady = !useFallback;
    console.log(
      `Connecté à PostgreSQL (banque : PostgreSQL, statistiques : ${dbReady ? 'PostgreSQL' : 'données locales'}).`
    );
    return { mode: 'postgres' };
  } catch (err) {
    console.error('PostgreSQL indisponible — la partie bancaire ne peut pas démarrer :', err.message);
    pool = null;
    dbReady = false;
    bankingReady = false;
    return { mode: 'fallback' };
  }
}

export function isBankingReady() {
  return bankingReady;
}

function requirePool() {
  if (!bankingReady || !pool) {
    const err = new Error('Base de données indisponible. Vérifiez DATABASE_URL dans server/.env.');
    err.status = 503;
    throw err;
  }
  return pool;
}

export function query(text, params) {
  return requirePool().query(text, params);
}

/** Exécute fn(client) dans une transaction SQL (BEGIN / COMMIT / ROLLBACK). */
export async function withTransaction(fn) {
  const client = await requirePool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getFinancialStats() {
  if (dbReady && pool) {
    const { rows } = await pool.query(
      'SELECT * FROM financial_stats ORDER BY year ASC'
    );
    return rows;
  }
  return financialStats;
}

export async function getDepositBreakdown(year = 2025) {
  if (dbReady && pool) {
    const { rows } = await pool.query(
      'SELECT * FROM deposit_breakdown WHERE year = $1 ORDER BY amount_mdt DESC',
      [year]
    );
    return rows;
  }
  return depositBreakdown.filter((d) => d.year === Number(year));
}

export async function getServices() {
  if (dbReady && pool) {
    const { rows } = await pool.query('SELECT * FROM services ORDER BY id ASC');
    return rows;
  }
  return services;
}

export async function getBranches(region) {
  if (dbReady && pool) {
    if (region && region !== 'all') {
      const { rows } = await pool.query(
        'SELECT * FROM branches WHERE region = $1 ORDER BY city, name',
        [region]
      );
      return rows;
    }
    const { rows } = await pool.query('SELECT * FROM branches ORDER BY region, city, name');
    return rows;
  }

  if (region && region !== 'all') {
    return branches.filter((b) => b.region === region);
  }
  return branches;
}

export async function saveContactMessage({ full_name, email, subject, message }) {
  if (dbReady && pool) {
    const { rows } = await pool.query(
      `INSERT INTO contact_messages (full_name, email, subject, message)
       VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
      [full_name, email, subject, message]
    );
    return rows[0];
  }

  return {
    id: Date.now(),
    created_at: new Date().toISOString(),
    stored: 'memory',
  };
}

export function getBankInfo() {
  return bankInfo;
}
