#!/usr/bin/env node
// Simple migration runner: applies SQL files from migrations/ in alphabetical order to Postgres
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function run() {
  const DATABASE_URL = process.env.DATABASE_URL;
  if (!DATABASE_URL) {
    console.error('DATABASE_URL not set. Aborting migrations.');
    process.exit(1);
  }
  const client = new Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();
  const migrationsDir = path.join(__dirname, '..', 'migrations');
  if (!fs.existsSync(migrationsDir)) { console.log('No migrations directory found.'); process.exit(0); }
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, f), 'utf8');
    console.log('Applying', f);
    try { await client.query(sql); } catch (e) { console.error('Migration error', e.message); await client.end(); process.exit(1); }
  }
  await client.end();
  console.log('Migrations applied');
}
run();
