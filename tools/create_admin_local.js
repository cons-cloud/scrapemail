#!/usr/bin/env node
const readline = require('readline');
const bcrypt = require('bcryptjs');
const db = require('../db');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function question(q) { return new Promise(resolve => rl.question(q, ans => resolve(ans))); }

(async () => {
  try {
    const email = (process.env.ADMIN_EMAIL) ? process.env.ADMIN_EMAIL : (await question('Email admin: '));
    const pass = (process.env.ADMIN_PASS) ? process.env.ADMIN_PASS : (await question('Mot de passe admin: '));
    if (!email || !pass) {
      console.error('Email et mot de passe requis');
      process.exit(1);
    }
    const hash = await bcrypt.hash(pass, 10);
    const existing = await db.getUserByEmail(email);
    if (existing) {
      console.log('Utilisateur existant. Mise à jour du mot de passe et privileges admin.');
      // createUser not used; update password if db layer supports it
      try {
        if (typeof db.setAdmin === 'function') await db.setAdmin(existing.id);
        if (typeof db.updatePassword === 'function') await db.updatePassword(existing.id, hash);
        else {
          // fallback for JSON DB
          const fs = require('fs');
          const p = require('path').join(__dirname, '..', 'data', 'db.json');
          if (fs.existsSync(p)) {
            const json = JSON.parse(fs.readFileSync(p, 'utf8'));
            const u = json.users.find(u => u.email === email);
            if (u) { u.password_hash = hash; u.is_admin = 1; fs.writeFileSync(p, JSON.stringify(json, null, 2)); }
          }
        }
      } catch (e) { console.error('Impossible de mettre à jour via API DB:', e.message); }
      console.log('Fini.');
      process.exit(0);
    } else {
      const id = await db.createUser(email, hash);
      try { if (typeof db.setAdmin === 'function') await db.setAdmin(id); } catch (e) { }
      console.log('Admin créé avec id:', id);
      process.exit(0);
    }
  } catch (e) {
    console.error('Erreur:', e && e.message);
    process.exit(1);
  }
})();
