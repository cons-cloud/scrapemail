#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const axios = require('axios');

if (process.argv.length < 3) {
  console.error('Usage: node tools/send_from_csv.js <csvPath> [serverUrl]');
  process.exit(1);
}

const csvPath = path.resolve(process.argv[2]);
const serverUrl = process.argv[3] || 'http://localhost:3000/api/bulk-send';

if (!fs.existsSync(csvPath)) {
  console.error('Fichier CSV introuvable:', csvPath);
  process.exit(1);
}

const content = fs.readFileSync(csvPath, 'utf8');
const lines = content.split(/\r?\n/).filter(l => l.trim() !== '');
if (lines.length < 2) {
  console.error('CSV vide ou invalide');
  process.exit(1);
}

const headers = lines[0].split(',').map(h => h.trim());
const rows = [];
for (let i = 1; i < lines.length; i++) {
  const values = lines[i].split(',');
  if (values.length === headers.length) {
    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx].trim(); });
    rows.push(row);
  }
}

const recipients = rows.map(r => ({ email: r.email, messageText: r.message || undefined }));

(async () => {
  try {
    const payload = {
      config: {
        emailUser: process.env.SMTP_USER,
        emailPass: process.env.SMTP_PASS,
        smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
        smtpPort: parseInt(process.env.SMTP_PORT, 10) || 587,
        messageText: process.env.MESSAGE_TEXT || ''
      },
      recipients
    };

    const resp = await axios.post(serverUrl, payload, { timeout: 60000 });
    const data = resp.data;
    if (data && data.summary) {
      console.log(`\n--- Progression ---`);
      console.log(`Total: ${data.summary.total}`);
      console.log(`Envoyés: ${data.summary.sent}`);
      console.log(`Échecs: ${data.summary.failed}`);
      console.log(`Taux de succès: ${data.summary.successRate}%`);
      console.log(`Temps estimé: ${data.summary.estimatedTime} min`);
    }
    if (data && Array.isArray(data.results)) {
      console.log('\n--- Statut par email ---');
      data.results.forEach((r, i) => {
        if (r.success) {
          console.log(`✅ [${i+1}] ${r.email} envoyé (ID: ${r.messageId || 'N/A'})`);
        } else {
          console.log(`❌ [${i+1}] ${r.email} échec: ${r.error || 'Erreur inconnue'}`);
        }
      });
    }
    if (!data || (!data.summary && !data.results)) {
      console.log('Réponse serveur:', data);
    }
  } catch (err) {
    console.error('Erreur:', err && err.message);
  }
})();
