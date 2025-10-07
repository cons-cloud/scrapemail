#!/usr/bin/env node
const bcrypt = require('bcryptjs');
const db = require('../db');
const crypto = require('crypto');

async function run() {
  const email = process.env.ADMIN_EMAIL || 'Tazlouya@gmaail.com';
  const pass = process.env.ADMIN_PASS || crypto.randomBytes(10).toString('base64');
  const hash = await bcrypt.hash(pass, 10);
  if (process.env.DATABASE_URL) {
    const id = await db.createUser(email, hash);
    const { Client } = require('pg');
    const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
    await client.connect();
    await client.query('UPDATE users SET is_admin = true WHERE id = $1', [id]);
    await client.end();
    console.log('Admin created with id', id);
    console.log('Email:', email);
    console.log('Password:', pass);
  } else {
    const id = db.createUser(email, hash);
    const localDb = require('better-sqlite3')(require('path').join(__dirname, '..', 'data', 'hyperemail.db'));
    localDb.prepare('UPDATE users SET is_admin = 1 WHERE id = ?').run(id);
    console.log('Admin created with id', id);
    console.log('Email:', email);
    console.log('Password:', pass);
  }
}

run().catch(err => console.error(err));
