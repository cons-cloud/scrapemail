#!/usr/bin/env node
const bcrypt = require('bcryptjs');
const db = require('../db');

async function run() {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    console.error('Usage: node tools/create_admin.js email password');
    process.exit(1);
  }
  const [email, password] = args;
  if (password.length < 8) {
    console.error('Password must be at least 8 characters');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  if (process.env.DATABASE_URL) {
    const id = await db.createUser(email, hash);
    // set is_admin true
    const { Client } = require('pg');
    const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
    await client.connect();
    await client.query('UPDATE users SET is_admin = true WHERE id = $1', [id]);
    await client.end();
    console.log('Admin created with id', id);
  } else {
    const id = db.createUser(email, hash);
    const localDb = require('better-sqlite3')(require('path').join(__dirname, '..', 'data', 'hyperemail.db'));
    localDb.prepare('UPDATE users SET is_admin = 1 WHERE id = ?').run(id);
    console.log('Admin created with id', id);
  }
}

run().catch(err => console.error(err));
