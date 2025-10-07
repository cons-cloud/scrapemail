const path = require('path');
const fs = require('fs');
const DATABASE_URL = process.env.DATABASE_URL;

if (DATABASE_URL) {
  // Use Postgres - lazy client to avoid failing on cold starts in serverless environments
  const { Client } = require('pg');
  let client = null;

  async function ensureClient() {
    if (client) return client;
    client = new Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
    await client.connect();
    // Initialize tables if they don't exist (best-effort)
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
          quota_hour INTEGER NOT NULL DEFAULT 100,
          is_admin BOOLEAN NOT NULL DEFAULT false
        );

        CREATE TABLE IF NOT EXISTS send_logs (
          id SERIAL PRIMARY KEY,
          user_id INTEGER,
          recipient_email TEXT,
          success BOOLEAN,
          message_id TEXT,
          error TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS templates (
          id SERIAL PRIMARY KEY,
          user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          from_email TEXT,
          sujet TEXT,
          message TEXT
        );

        CREATE TABLE IF NOT EXISTS pending_lists (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          mode TEXT,
          name TEXT,
          sent BOOLEAN DEFAULT false,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
          sent_at TIMESTAMP WITH TIME ZONE
        );

        CREATE TABLE IF NOT EXISTS pending_recipients (
          id SERIAL PRIMARY KEY,
          list_id INTEGER REFERENCES pending_lists(id) ON DELETE CASCADE,
          email TEXT,
          phone TEXT,
          address TEXT,
          source TEXT,
          name TEXT
        );

        CREATE TABLE IF NOT EXISTS revoked_tokens (
          id SERIAL PRIMARY KEY,
          token TEXT UNIQUE NOT NULL,
          expires_at TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        );
      `);
    } catch (e) {
      console.warn('Warning: failed to initialize Postgres DB schema at startup:', e && e.message);
    }
    return client;
  }

  async function runQuery(text, params) {
    try {
      const c = await ensureClient();
      return await c.query(text, params);
    } catch (err) {
      // on connection errors, try to re-create the client once
      console.warn('Postgres query error, attempting reconnect:', err && err.message);
      try {
        if (client) {
          try { await client.end(); } catch (e) { }
          client = null;
        }
        const c2 = await ensureClient();
        return await c2.query(text, params);
      } catch (e2) {
        console.error('Postgres persistent error:', e2 && e2.message);
        throw e2;
      }
    }
  }

  module.exports = {
    createUser: async (email, passwordHash) => {
      const r = await runQuery('INSERT INTO users (email, password_hash) VALUES ($1,$2) RETURNING id', [email, passwordHash]);
      return r.rows[0].id;
    },
    getUserByEmail: async (email) => {
      const r = await runQuery('SELECT * FROM users WHERE email = $1', [email]);
      return r.rows[0];
    },
    getUserById: async (id) => {
      const r = await runQuery('SELECT * FROM users WHERE id = $1', [id]);
      return r.rows[0];
    },
    addLog: async (userId, recipientEmail, success, messageId, error) => {
      await runQuery('INSERT INTO send_logs (user_id, recipient_email, success, message_id, error) VALUES ($1,$2,$3,$4,$5)', [userId, recipientEmail, success, messageId, error]);
    },
    countSendsLastHour: async (userId) => {
      const r = await runQuery("SELECT COUNT(*) as c FROM send_logs WHERE user_id = $1 AND created_at >= now() - interval '1 hour'", [userId]);
      return parseInt(r.rows[0].c, 10) || 0;
    },
    // Templates and pending lists
    saveTemplate: async (userId, fromEmail, sujet, message) => {
      await runQuery(`
        INSERT INTO templates (user_id, from_email, sujet, message) VALUES ($1,$2,$3,$4)
        ON CONFLICT (user_id) DO UPDATE SET from_email = EXCLUDED.from_email, sujet = EXCLUDED.sujet, message = EXCLUDED.message
      `, [userId, fromEmail, sujet, message]);
    },
    getTemplate: async (userId) => {
      const r = await runQuery('SELECT * FROM templates WHERE user_id = $1', [userId]);
      return r.rows[0];
    },
    createPendingList: async (userId, mode, name) => {
      const r = await runQuery('INSERT INTO pending_lists (user_id, mode, name, created_at) VALUES ($1,$2,$3, now()) RETURNING id', [userId, mode, name || null]);
      return r.rows[0].id;
    },
    addPendingRecipient: async (listId, email, phone, address, source, name) => {
      await runQuery('INSERT INTO pending_recipients (list_id, email, phone, address, source, name) VALUES ($1,$2,$3,$4,$5,$6)', [listId, email, phone, address, source, name]);
    },
    getPendingListsForUser: async (userId) => {
      const r = await runQuery('SELECT * FROM pending_lists WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
      return r.rows;
    },
    getRecipientsForList: async (listId) => {
      const r = await runQuery('SELECT * FROM pending_recipients WHERE list_id = $1', [listId]);
      return r.rows;
    },
    markListSent: async (listId) => {
      await runQuery('UPDATE pending_lists SET sent = true, sent_at = now() WHERE id = $1', [listId]);
    },
    setAdmin: async (userId) => {
      await runQuery('UPDATE users SET is_admin = true WHERE id = $1', [userId]);
    },
    addRevokedToken: async (token, expiresAt) => {
      try {
        await runQuery('INSERT INTO revoked_tokens (token, expires_at) VALUES ($1, $2) ON CONFLICT (token) DO NOTHING', [token, expiresAt]);
      } catch (e) { /* ignore */ }
    },
    isTokenRevoked: async (token) => {
      const r = await runQuery('SELECT 1 FROM revoked_tokens WHERE token = $1 LIMIT 1', [token]);
      return r.rows.length > 0;
    }
  };

} else if (process.env.USE_SQLITE) {
  // Optional: use better-sqlite3 local DB if explicitly requested via USE_SQLITE=1
  // Note: this requires installing the native dependency `better-sqlite3` and
  // appropriate build tools on Windows (or use WSL / Docker). If not installed
  // the require will throw.
  const Database = require('better-sqlite3');
  const dbPath = path.join(__dirname, 'data', 'hyperemail.db');
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  const localDb = new Database(dbPath);

  // Initialize tables if they don't exist
  localDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT (datetime('now')),
      quota_hour INTEGER NOT NULL DEFAULT 100,
      is_admin INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS send_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      recipient_email TEXT,
      success INTEGER,
      message_id TEXT,
      error TEXT,
      created_at DATETIME DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE,
      from_email TEXT,
      sujet TEXT,
      message TEXT
    );

    CREATE TABLE IF NOT EXISTS pending_lists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      mode TEXT,
      name TEXT,
      sent INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now')),
      sent_at DATETIME
    );

    CREATE TABLE IF NOT EXISTS pending_recipients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      list_id INTEGER,
      email TEXT,
      phone TEXT,
      address TEXT,
      source TEXT,
      name TEXT
    );

    CREATE TABLE IF NOT EXISTS revoked_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT UNIQUE NOT NULL,
      expires_at DATETIME,
      created_at DATETIME DEFAULT (datetime('now'))
    );
  `);

  module.exports = {
    createUser: async (email, passwordHash) => {
      const stmt = localDb.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)');
      const info = stmt.run(email, passwordHash);
      return info.lastInsertRowid;
    },
    getUserByEmail: async (email) => {
      const stmt = localDb.prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
      return stmt.get(email) || null;
    },
    getUserById: async (id) => {
      const stmt = localDb.prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
      return stmt.get(id) || null;
    },
    addLog: async (userId, recipientEmail, success, messageId, errorText) => {
      const stmt = localDb.prepare('INSERT INTO send_logs (user_id, recipient_email, success, message_id, error) VALUES (?,?,?,?,?)');
      stmt.run(userId, recipientEmail, success ? 1 : 0, messageId || null, errorText || null);
    },
    countSendsLastHour: async (userId) => {
      const stmt = localDb.prepare("SELECT COUNT(*) as c FROM send_logs WHERE user_id = ? AND datetime(created_at) >= datetime('now','-1 hour')");
      const r = stmt.get(userId);
      return parseInt(r.c, 10) || 0;
    },
    saveTemplate: async (userId, fromEmail, sujet, message) => {
      const upsert = localDb.prepare(`INSERT INTO templates (user_id, from_email, sujet, message) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET from_email=excluded.from_email, sujet=excluded.sujet, message=excluded.message`);
      try { upsert.run(userId, fromEmail, sujet, message); } catch (e) {
        const exists = localDb.prepare('SELECT id FROM templates WHERE user_id = ?').get(userId);
        if (exists) localDb.prepare('UPDATE templates SET from_email = ?, sujet = ?, message = ? WHERE user_id = ?').run(fromEmail, sujet, message, userId);
        else localDb.prepare('INSERT INTO templates (user_id, from_email, sujet, message) VALUES (?,?,?,?)').run(userId, fromEmail, sujet, message);
      }
    },
    getTemplate: async (userId) => {
      const stmt = localDb.prepare('SELECT * FROM templates WHERE user_id = ? LIMIT 1');
      return stmt.get(userId) || null;
    },
    createPendingList: async (userId, mode, name) => {
      const stmt = localDb.prepare('INSERT INTO pending_lists (user_id, mode, name, created_at) VALUES (?,?,?,datetime("now"))');
      const info = stmt.run(userId, mode, name || null);
      return info.lastInsertRowid;
    },
    addPendingRecipient: async (listId, email, phone, address, source, name) => {
      const stmt = localDb.prepare('INSERT INTO pending_recipients (list_id, email, phone, address, source, name) VALUES (?,?,?,?,?,?)');
      stmt.run(listId, email || null, phone || null, address || null, source || null, name || null);
    },
    getPendingListsForUser: async (userId) => {
      const stmt = localDb.prepare('SELECT * FROM pending_lists WHERE user_id = ? ORDER BY created_at DESC');
      return stmt.all(userId) || [];
    },
    getPendingListById: async (id) => {
      const stmt = localDb.prepare('SELECT * FROM pending_lists WHERE id = ? LIMIT 1');
      return stmt.get(id) || null;
    },
    getRecipientsForList: async (listId) => {
      const stmt = localDb.prepare('SELECT * FROM pending_recipients WHERE list_id = ?');
      return stmt.all(listId) || [];
    },
    markListSent: async (listId) => {
      localDb.prepare('UPDATE pending_lists SET sent = 1, sent_at = datetime("now") WHERE id = ?').run(listId);
    },
    deletePendingList: async (listId) => {
      localDb.prepare('DELETE FROM pending_recipients WHERE list_id = ?').run(listId);
      localDb.prepare('DELETE FROM pending_lists WHERE id = ?').run(listId);
    },
    setAdmin: async (userId) => {
      localDb.prepare('UPDATE users SET is_admin = 1 WHERE id = ?').run(userId);
    },
    addRevokedToken: async (token, expiresAt) => {
      try { localDb.prepare('INSERT OR IGNORE INTO revoked_tokens (token, expires_at) VALUES (?,?)').run(token, expiresAt ? expiresAt.toISOString() : null); } catch (e) { }
    },
    isTokenRevoked: async (token) => {
      const r = localDb.prepare('SELECT 1 FROM revoked_tokens WHERE token = ? LIMIT 1').get(token);
      return !!r;
    }
  };

} else {
  // Lightweight JSON-file storage fallback for local development (no native deps)
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  const filePath = path.join(dataDir, 'db.json');

  // initialize file if missing
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify({ users: [], send_logs: [], templates: [], pending_lists: [], pending_recipients: [], revoked_tokens: [] }, null, 2));
  }

  function read() {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }

  function write(data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }

  function nextId(arr) {
    if (!arr || arr.length === 0) return 1;
    return Math.max(...arr.map(x => x.id || 0)) + 1;
  }

  module.exports = {
    createUser: async (email, passwordHash) => {
      const db = read();
      const id = nextId(db.users);
      const user = { id, email, password_hash: passwordHash, created_at: new Date().toISOString(), quota_hour: 100, is_admin: 0 };
      db.users.push(user);
      write(db);
      return id;
    },
    getUserByEmail: async (email) => {
      const db = read();
      return db.users.find(u => u.email === email) || null;
    },
    getUserById: async (id) => {
      const db = read();
      return db.users.find(u => u.id === id) || null;
    },
    addLog: async (userId, recipientEmail, success, messageId, errorText) => {
      const db = read();
      db.send_logs.push({ id: nextId(db.send_logs), user_id: userId, recipient_email: recipientEmail, success: !!success, message_id: messageId || null, error: errorText || null, created_at: new Date().toISOString() });
      write(db);
    },
    countSendsLastHour: async (userId) => {
      const db = read();
      const oneHourAgo = Date.now() - 60 * 60 * 1000;
      return db.send_logs.filter(s => s.user_id === userId && new Date(s.created_at).getTime() >= oneHourAgo).length;
    },
    saveTemplate: async (userId, fromEmail, sujet, message) => {
      const db = read();
      const existing = db.templates.find(t => t.user_id === userId);
      if (existing) {
        existing.from_email = fromEmail; existing.sujet = sujet; existing.message = message;
      } else {
        db.templates.push({ id: nextId(db.templates), user_id: userId, from_email: fromEmail, sujet, message });
      }
      write(db);
    },
    getTemplate: async (userId) => {
      const db = read();
      return db.templates.find(t => t.user_id === userId) || null;
    },
    createPendingList: async (userId, mode, name) => {
      const db = read();
      const id = nextId(db.pending_lists);
      db.pending_lists.push({ id, user_id: userId, mode, name, sent: false, created_at: new Date().toISOString() });
      write(db);
      return id;
    },
    addPendingRecipient: async (listId, email, phone, address, source, name) => {
      const db = read();
      db.pending_recipients.push({ id: nextId(db.pending_recipients), list_id: listId, email: email || null, phone: phone || null, address: address || null, source: source || null, name: name || null });
      write(db);
    },
    getPendingListsForUser: async (userId) => {
      const db = read();
      return db.pending_lists.filter(l => l.user_id === userId).sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
    },
    getPendingListById: async (id) => {
      const db = read();
      return db.pending_lists.find(l => l.id === id) || null;
    },
    getRecipientsForList: async (listId) => {
      const db = read();
      return db.pending_recipients.filter(r => r.list_id === listId) || [];
    },
    markListSent: async (listId) => {
      const db = read();
      const l = db.pending_lists.find(x => x.id === listId);
      if (l) { l.sent = true; l.sent_at = new Date().toISOString(); write(db); }
    },
    deletePendingList: async (listId) => {
      const db = read();
      db.pending_recipients = db.pending_recipients.filter(r => r.list_id !== listId);
      db.pending_lists = db.pending_lists.filter(l => l.id !== listId);
      write(db);
    },
    setAdmin: async (userId) => {
      const db = read();
      const u = db.users.find(x => x.id === userId);
      if (u) { u.is_admin = 1; write(db); }
    },
    addRevokedToken: async (token, expiresAt) => {
      const db = read();
      if (!db.revoked_tokens.find(t => t.token === token)) {
        db.revoked_tokens.push({ id: nextId(db.revoked_tokens), token, expires_at: expiresAt ? expiresAt.toISOString() : null, created_at: new Date().toISOString() });
        write(db);
      }
    },
    isTokenRevoked: async (token) => {
      const db = read();
      return !!db.revoked_tokens.find(t => t.token === token);
    }
  };

}
