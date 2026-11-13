import pg from 'pg';
import dotenv from 'dotenv';
import {
  financialStats,
  depositBreakdown,
  services,
  branches,
} from './data/fallback.js';

dotenv.config();

const { Pool } = pg;

async function seed() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query(`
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
    `);

    await client.query('TRUNCATE financial_stats, deposit_breakdown, services, branches RESTART IDENTITY CASCADE');

    for (const row of financialStats) {
      await client.query(
        `INSERT INTO financial_stats
         (year, deposits_mdt, loans_mdt, revenue_mdt, net_result_mdt, total_assets_mdt, employees, branches)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          row.year,
          row.deposits_mdt,
          row.loans_mdt,
          row.revenue_mdt,
          row.net_result_mdt,
          row.total_assets_mdt,
          row.employees,
          row.branches,
        ]
      );
    }

    for (const row of depositBreakdown) {
      await client.query(
        `INSERT INTO deposit_breakdown (year, category, amount_mdt) VALUES ($1,$2,$3)`,
        [row.year, row.category, row.amount_mdt]
      );
    }

    for (const row of services) {
      await client.query(
        `INSERT INTO services (title, description, category, icon) VALUES ($1,$2,$3,$4)`,
        [row.title, row.description, row.category, row.icon]
      );
    }

    for (const row of branches) {
      await client.query(
        `INSERT INTO branches (name, city, address, phone, region) VALUES ($1,$2,$3,$4,$5)`,
        [row.name, row.city, row.address, row.phone, row.region]
      );
    }

    await client.query('COMMIT');
    console.log('Database seeded successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
