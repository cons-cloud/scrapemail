#!/usr/bin/env node
// Remove a user by email (Postgres or JSON fallback)
const db = require('../db');
const fs = require('fs');
const path = require('path');

async function remove(email) {
  if (!email) {
    console.error('Usage: node tools/remove_user.js user@example.com');
    process.exit(1);
  }
  try {
    // If DB is Postgres (DATABASE_URL present), we expect db module to expose a method
    if (process.env.DATABASE_URL) {
      // Try to find user
      const user = await db.getUserByEmail(email);
      if (!user) { console.log('User not found:', email); process.exit(0); }
      // Delete user via direct query if supported
      try {
        if (typeof db.deleteUserById === 'function') { await db.deleteUserById(user.id); console.log('Deleted user', email); process.exit(0); }
      } catch (e) { /* ignore */ }
      // fallback: use pg directly
      const { Client } = require('pg');
      const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
      await client.connect();
      await client.query('DELETE FROM users WHERE id = $1', [user.id]);
      await client.end();
      console.log('Deleted user', email);
      process.exit(0);
    } else {
      // JSON fallback
      const p = path.join(__dirname, '..', 'data', 'db.json');
      if (!fs.existsSync(p)) { console.log('Local DB file not found:', p); process.exit(1); }
      const json = JSON.parse(fs.readFileSync(p, 'utf8'));
      const before = json.users.length;
      json.users = json.users.filter(u => u.email !== email);
      const after = json.users.length;
      fs.writeFileSync(p, JSON.stringify(json, null, 2));
      console.log(`Removed ${before-after} user(s)`);
      process.exit(0);
    }
  } catch (e) {
    console.error('Error removing user:', e && e.message);
    process.exit(1);
  }
}

const email = process.argv[2];
remove(email);
