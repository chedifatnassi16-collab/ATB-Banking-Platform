import pg from 'pg';
import dotenv from 'dotenv';
import {
  financialStats,
  depositBreakdown,
  services,
  branches,
  bankInfo,
} from './data/fallback.js';

dotenv.config();

const { Pool } = pg;
const useFallback = process.env.USE_FALLBACK !== 'false';

let pool = null;
let dbReady = false;

export async function initDb() {
  if (useFallback) {
    console.log('Using in-memory fallback data (set USE_FALLBACK=false to use PostgreSQL).');
    return { mode: 'fallback' };
  }

  try {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query('SELECT 1');
    dbReady = true;
    console.log('Connected to PostgreSQL.');
    return { mode: 'postgres' };
  } catch (err) {
    console.warn('PostgreSQL unavailable, falling back to local data:', err.message);
    pool = null;
    dbReady = false;
    return { mode: 'fallback' };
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
