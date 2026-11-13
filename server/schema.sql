-- ATB Bank Tunisia database schema
CREATE DATABASE atb_bank;

\c atb_bank;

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
