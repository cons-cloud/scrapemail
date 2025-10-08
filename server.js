// Load .env in development
try { require('dotenv').config(); } catch (e) { }
const express = require('express');
const nodemailer = require('nodemailer');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const { createRemoteJWKSet, jwtVerify } = (() => { try { return require('jose'); } catch (e) { return {}; } })();
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
let sendgrid = null;
if (process.env.SENDGRID_API_KEY) {
    sendgrid = require('@sendgrid/mail');
    sendgrid.setApiKey(process.env.SENDGRID_API_KEY);
}

const app = express();
const PORT = process.env.PORT || process.env.RAILWAY_PORT || 3001;
const MAX_RECIPIENTS = parseInt(process.env.MAX_RECIPIENTS || '100000', 10);
const cookieParser = require('cookie-parser');
app.use(cookieParser());

// Helper: ensure a dedicated API user exists when using API_KEY (for list storage)
async function ensureApiUser() {
    const apiEmail = process.env.API_USER_EMAIL || 'api@local';
    try {
        let u = await db.getUserByEmail(apiEmail);
        if (!u) {
            const hash = await bcrypt.hash(process.env.API_USER_PASS || 'api-local-pass', 10);
            const id = await db.createUser(apiEmail, hash);
            try { await db.setAdmin(id); } catch (e) { }
            u = { id, email: apiEmail };
        }
        return u.id;
    } catch (e) {
        return null;
    }
}

// Security Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
            fontSrc: ["'self'", "https://cdnjs.cloudflare.com"],
            scriptSrc: ["'self'", 'https://cdn.jsdelivr.net', 'https://unpkg.com'],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
    hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
    }
}));

// Rate limiting pour prévenir les abus
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limite de 100 requêtes par IP
    message: 'Trop de requêtes depuis cette IP, veuillez réessayer plus tard.',
    standardHeaders: true,
    legacyHeaders: false,
});

const emailLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 heure
    max: 50, // limite de 50 emails par heure par IP
    message: 'Limite d\'envoi d\'emails atteinte, veuillez réessayer plus tard.',
});

app.use(limiter);
app.use(cors({
    origin: (process.env.ALLOWED_ORIGINS && process.env.ALLOWED_ORIGINS !== '') ? process.env.ALLOWED_ORIGINS.split(',') : (process.env.NODE_ENV === 'production' ? false : '*'),
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
}));
app.use(express.json({ limit: '10mb' }));
// Accès direct à l'interface principale sans authentification
app.use(async (req, res, next) => {
    // Accès autorisé sans authentification
    if (req.path === '/' || req.path === '/index.html') {
        return next();
    }
    next();
});

app.use(express.static('public', {
    maxAge: '1d',
    etag: true,
}));

// Minimal config endpoint to expose Supabase config to frontend
app.get('/config', (req, res) => {
    res.json({
        supabaseUrl: process.env.SUPABASE_URL || null,
        supabaseAnonKey: process.env.SUPABASE_ANON_KEY || null
    });
});

// Route principale
// Middleware to protect web pages
async function requireSiteAuth(req, res, next) {
    // Check cookie first
    const token = req.cookies && req.cookies.hyperemail_token;
    const authHeader = req.headers.authorization || '';
    let t = token || (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);
    if (!t) return res.redirect('/login');
    // Accept either local JWT or Supabase JWT (if configured)
    try {
        let payload = null;
        const isSupabase = process.env.SUPABASE_URL && process.env.SUPABASE_JWT_AUD;
        if (isSupabase && createRemoteJWKSet) {
            // try Supabase verification first
            const url = new URL('/auth/v1/keys', process.env.SUPABASE_URL);
            const JWKS = createRemoteJWKSet(url);
            try {
                const { payload: p } = await jwtVerify(t, JWKS, { audience: process.env.SUPABASE_JWT_AUD });
                payload = { sub: p.sub, email: p.email };
            } catch (e) {
                // fallback to Supabase shared secret if provided
                if (process.env.SUPABASE_JWT_SECRET) {
                    try {
                        const p2 = jwt.verify(t, process.env.SUPABASE_JWT_SECRET);
                        payload = { sub: p2.sub, email: p2.email };
                    } catch (e2) {
                        // final fallback to local JWT
                        payload = jwt.verify(t, process.env.JWT_SECRET || 'change-me');
                    }
                } else {
                    // final fallback to local JWT
                    payload = jwt.verify(t, process.env.JWT_SECRET || 'change-me');
                }
            }
        } else {
            // If Supabase shared secret available, try it first
            if (isSupabase && process.env.SUPABASE_JWT_SECRET) {
                try {
                    const p2 = jwt.verify(t, process.env.SUPABASE_JWT_SECRET);
                    payload = { sub: p2.sub, email: p2.email };
                } catch (e2) {
                    payload = jwt.verify(t, process.env.JWT_SECRET || 'change-me');
                }
            } else {
                payload = jwt.verify(t, process.env.JWT_SECRET || 'change-me');
            }
        }
        // Enforce single allowed email if configured
        const allowed = process.env.ALLOWED_EMAIL && process.env.ALLOWED_EMAIL.trim();
        if (allowed && payload && payload.email && String(payload.email).toLowerCase() !== String(allowed).toLowerCase()) {
            return res.redirect('/login');
        }
        // check if token revoked
        (async () => {
            try {
                const revoked = await db.isTokenRevoked(t);
                if (revoked) return res.redirect('/login');
                req.user = payload;
                return next();
            } catch (e) {
                return res.redirect('/login');
            }
        })();
    } catch (err) {
        return res.redirect('/login');
    }
}

// Logout: revoke token server-side and clear cookie
app.post('/auth/logout', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || (req.cookies && req.cookies.hyperemail_token);
    if (!token) return res.json({ success: true });
    try {
        const payload = jwt.decode(token);
        const exp = payload && payload.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 24 * 3600 * 1000);
        await db.addRevokedToken(token, exp);
        res.clearCookie('hyperemail_token');
        return res.json({ success: true });
    } catch (e) {
        res.clearCookie('hyperemail_token');
        return res.json({ success: true });
    }
});

app.get('/', async (req, res, next) => {
    // Accès direct à l'interface principale sans authentification
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
// Redirection de la page login vers la page principale
app.get('/login', (req, res) => {
    res.redirect('/');
});

// Auth endpoints
app.post('/auth/register', async (req, res) => {
    // Registration disabled. Only the preconfigured admin account can be used.
    return res.status(403).json({ success: false, error: 'Inscription désactivée' });
});

app.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: 'Email et mot de passe requis' });
    // Enforce allowed email if configured
    const allowed = process.env.ALLOWED_EMAIL && process.env.ALLOWED_EMAIL.trim();
    if (allowed && String(email).toLowerCase() !== String(allowed).toLowerCase()) {
        return res.status(403).json({ success: false, error: 'Accès non autorisé' });
    }
    const user = await db.getUserByEmail(email);
    if (!user) return res.status(400).json({ success: false, error: 'Utilisateur inconnu' });
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ success: false, error: 'Mot de passe incorrect' });
    const token = jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET || 'change-me', { expiresIn: '8h' });
    res.json({ success: true, token });
});

// Return information about the authenticated user
app.get('/auth/me', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const cookieToken = req.cookies && req.cookies.hyperemail_token;
    const tokenToUse = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || cookieToken;
    if (!tokenToUse) return res.status(401).json({ success: false, error: 'Token manquant' });
    const isSupabase = process.env.SUPABASE_URL && process.env.SUPABASE_JWT_AUD && createRemoteJWKSet;
    if (isSupabase) {
        try {
            const url = new URL('/auth/v1/keys', process.env.SUPABASE_URL);
            const JWKS = createRemoteJWKSet(url);
            const { payload } = await jwtVerify(tokenToUse, JWKS, { audience: process.env.SUPABASE_JWT_AUD });
            // For Supabase users, return minimal profile without requiring local DB user
            return res.json({ success: true, user: { id: payload.sub, email: payload.email || null, is_admin: false, quota_hour: 100 } });
        } catch (e) {
            // fallback to Supabase shared secret if provided
            if (process.env.SUPABASE_JWT_SECRET) {
                try {
                    const p2 = jwt.verify(tokenToUse, process.env.SUPABASE_JWT_SECRET);
                    return res.json({ success: true, user: { id: p2.sub, email: p2.email || null, is_admin: false, quota_hour: 100 } });
                } catch (e2) {
                    // fallthrough to local JWT
                }
            }
        }
    }
    try {
        const payload = jwt.verify(tokenToUse, process.env.JWT_SECRET || 'change-me');
        const user = await db.getUserById(payload.sub);
        if (!user) return res.status(404).json({ success: false, error: 'Utilisateur non trouvé' });
        const isAdmin = (user.is_admin === 1 || user.is_admin === true || user.is_admin === '1');
        return res.json({ success: true, user: { id: user.id, email: user.email, is_admin: !!isAdmin, quota_hour: user.quota_hour } });
    } catch (err) {
        return res.status(401).json({ success: false, error: 'Token invalide' });
    }
});

// Serve admin UI (protected)
app.get('/admin', requireSiteAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Middleware: require admin
async function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'Admin token requis' });
    const token = authHeader.split(' ')[1];
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET || 'change-me');
        const user = await db.getUserById(payload.sub);
        if (!user || !user.is_admin) return res.status(403).json({ success: false, error: 'Accès refusé' });
        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({ success: false, error: 'Token invalide' });
    }
}

// Admin routes
app.get('/admin/users', requireAdmin, async (req, res) => {
    // Simple query - for Postgres this should be implemented via db module, here do a quick retrieval
    if (process.env.DATABASE_URL) {
        const { Client } = require('pg');
        const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
        await client.connect();
        const r = await client.query('SELECT id, email, quota_hour, is_admin, created_at FROM users ORDER BY id DESC');
        await client.end();
        return res.json({ success: true, users: r.rows });
    } else {
        const localDb = require('better-sqlite3')(require('path').join(__dirname, 'data', 'hyperemail.db'));
        const rows = localDb.prepare('SELECT id, email, quota_hour, is_admin, created_at FROM users ORDER BY id DESC').all();
        return res.json({ success: true, users: rows });
    }
});

app.get('/admin/logs', requireAdmin, async (req, res) => {
    if (process.env.DATABASE_URL) {
        const { Client } = require('pg');
        const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
        await client.connect();
        const r = await client.query('SELECT * FROM send_logs ORDER BY created_at DESC LIMIT 500');
        await client.end();
        return res.json({ success: true, logs: r.rows });
    } else {
        const localDb = require('better-sqlite3')(require('path').join(__dirname, 'data', 'hyperemail.db'));
        const rows = localDb.prepare('SELECT * FROM send_logs ORDER BY created_at DESC LIMIT 500').all();
        return res.json({ success: true, logs: rows });
    }
});

app.post('/admin/user/:id/quota', requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.id, 10);
    const { quota } = req.body;
    if (!Number.isInteger(quota) || quota < 0) return res.status(400).json({ success: false, error: 'Quota invalide' });
    if (process.env.DATABASE_URL) {
        const { Client } = require('pg');
        const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
        await client.connect();
        await client.query('UPDATE users SET quota_hour = $1 WHERE id = $2', [quota, userId]);
        await client.end();
    } else {
        const localDb = require('better-sqlite3')(require('path').join(__dirname, 'data', 'hyperemail.db'));
        localDb.prepare('UPDATE users SET quota_hour = ? WHERE id = ?').run(quota, userId);
    }
    res.json({ success: true });
});

// API pour envoyer un email
app.post('/api/send-email', emailLimiter, async (req, res) => {
    const { config, emailData } = req.body;
    
    // Validation des données
    if (!config || !emailData) {
        return res.status(400).json({
            success: false,
            error: 'Configuration ou données email manquantes'
        });
    }
    
    if (!config.emailUser || !config.emailPass || !config.smtpHost) {
        return res.status(400).json({
            success: false,
            error: 'Configuration email incomplète'
        });
    }
    
    if (!emailData.email || !emailData.sujet || !emailData.message) {
        return res.status(400).json({
            success: false,
            error: 'Données email incomplètes'
        });
    }
    
    // Validation de l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailData.email)) {
        return res.status(400).json({
            success: false,
            error: 'Adresse email invalide'
        });
    }
    
    try {
        // Créer le transporteur
        const transporter = nodemailer.createTransport({
            host: config.smtpHost,
            port: 587,
            secure: false,
            auth: {
                user: config.emailUser,
                pass: config.emailPass,
            },
        });
        
        // Sanitize les données pour prévenir les injections
        const sanitizeHtml = (text) => {
            return text
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };
        
        const sanitizedSubject = sanitizeHtml(emailData.sujet);
    const sanitizedMessageHtml = sanitizeHtml(emailData.message).replace(/\n/g, '<br>');
    const sanitizedMessageText = sanitizeHtml(emailData.message).replace(/\n/g, '\n');
        
        // Options de l'email
        const mailOptions = {
            from: config.emailUser,
            to: emailData.email,
            subject: sanitizedSubject,
            text: sanitizedMessageText,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #0f172a 0%, #1f2937 100%); padding: 30px; border-radius: 10px 10px 0 0;">
                        <h1 style="color: white; margin: 0; text-align: center;">
                            <span style="font-size: 2rem;">✉️</span><br>
                            ${sanitizedSubject}
                        </h1>
                    </div>
                    <div style="background: #f8f9fa; padding: 30px; border-radius:0 0 10px 10px;">
                        <div style="background: #e5e7eb; padding: 15px; border-radius: 8px; margin-bottom: 20px; font-size: 12px; color: #374151;">
                            <strong>IMAM COBAN</strong><br>
                            Route Château neuf, 26320, Saint-Marcel de Valence<br>
                            Tel: 0033607517416 | Email: francedemocratie26@gmail.com<br>
                            Site officiel: <a href="https://présidentielle2027.com" style="color: #2563eb;">https://présidentielle2027.com</a><br>
                            <small style="color: #6b7280;">Candidat indépendant - Élection présidentielle 2027</small>
                        </div>
                        <div style="font-size: 16px; line-height: 1.6; color: #333; white-space: pre-line;">
                            ${sanitizedMessageHtml}
                        </div>
                        <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
                        <p style="font-size: 12px; color: #666; text-align: center;">
                            Envoyé avec HyperEmail 📧
                        </p>
                    </div>
                </div>
            `,
            headers: {
                'Reply-To': config.emailUser,
                'List-Unsubscribe': `<mailto:${config.emailUser}?subject=unsubscribe>`,
                'X-Priority': '3',
                'X-MSMail-Priority': 'Normal',
                'Importance': 'Normal',
                'X-Mailer': 'HyperEmail v1.0',
                'X-Auto-Response-Suppress': 'All',
                'X-Spam-Check': '1',
                'X-Content-Type-Options': 'nosniff',
                'X-Frame-Options': 'DENY',
                'Precedence': 'bulk',
                'X-MC-Important': 'false',
                'X-MC-Track': 'false'
            }
        };
        
        // Envoyer l'email (SendGrid si disponible)
        if (sendgrid) {
            const sgMsg = {
                to: emailData.email,
                from: config.emailUser,
                subject: sanitizedSubject,
                text: sanitizedMessageText,
                html: sanitizedMessageHtml,
                // Ajouter une copie à l'expéditeur pour Gmail "Envoyés"
                cc: config.emailUser,
                headers: {
                    'Reply-To': config.emailUser,
                    'List-Unsubscribe': `<mailto:${config.emailUser}?subject=unsubscribe>`
                }
            };
            const sgRes = await sendgrid.send(sgMsg);
            const messageId = (sgRes && sgRes[0] && sgRes[0].headers && sgRes[0].headers['x-message-id']) || null;
            console.log(`✅ Email envoyé (SendGrid) à ${emailData.email}`);
            return res.json({ success: true, messageId, email: emailData.email });
        } else {
            // Pour Nodemailer, ajouter une copie à l'expéditeur
            mailOptions.cc = config.emailUser;
            const info = await transporter.sendMail(mailOptions);
            console.log(`✅ Email envoyé à ${emailData.email} - Message ID: ${info.messageId}`);
            return res.json({ success: true, messageId: info.messageId, email: emailData.email });
        }
        
    } catch (error) {
        console.error(`❌ Erreur lors de l'envoi à ${emailData.email}:`, error.message);
        
        res.status(500).json({
            success: false,
            error: 'Erreur lors de l\'envoi de l\'email',
            email: emailData.email
        });
    }
});

// API pour envoi en masse à partir d'un CSV ou d'un tableau JSON
app.post('/api/bulk-send', emailLimiter, async (req, res) => {
    // Auth: prefer JWT token (Authorization: Bearer <token>)
    const authHeader = req.headers.authorization || '';
    const cookieToken = req.cookies && req.cookies.hyperemail_token;
    let user = null;
    const tokenToUse = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || cookieToken;
    if (tokenToUse) {
        try {
            const payload = jwt.verify(tokenToUse, process.env.JWT_SECRET || 'change-me');
            user = await db.getUserById(payload.sub);
        } catch (err) {
            return res.status(401).json({ success: false, error: 'Token invalide' });
        }
    } else if (process.env.API_KEY) {
        // Fallback: API key in header x-api-key (backwards compatibility)
        const provided = req.headers['x-api-key'];
        if (!provided || provided !== process.env.API_KEY) {
            return res.status(401).json({ success: false, error: 'Clé API manquante ou invalide' });
        }
        // user stays null (anonymous usage limited by env quotas)
    } else {
        return res.status(401).json({ success: false, error: 'Authentification requise' });
    }
    
    // Compteurs pour le rapport
    let totalEmails = 0;
    let sentEmails = 0;
    let failedEmails = 0;

    let { config, recipients } = req.body;

    // If SendGrid is configured server-side, we only require a 'from' address (config.emailUser) or env SENDGRID_FROM
    if (sendgrid) {
        const from = (config && config.emailUser) || process.env.SENDGRID_FROM;
        if (!from) return res.status(400).json({ success: false, error: 'Adresse d\'expéditeur requise (config.emailUser) ou SENDGRID_FROM' });
        // ensure we set config.emailUser to from for downstream
        config = config || {};
        config.emailUser = config.emailUser || process.env.SENDGRID_FROM;
    } else {
        // Allow server-side SMTP defaults via env to avoid exposing credentials client-side
        const envHost = process.env.SMTP_HOST;
        const envUser = process.env.SMTP_USER;
        const envPass = process.env.SMTP_PASS;
        const envPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
        if ((!config || !config.emailUser || !config.emailPass || !config.smtpHost) && envHost && envUser && envPass) {
            config = Object.assign({}, config, {
                smtpHost: envHost,
                smtpPort: envPort,
                emailUser: config && config.emailUser ? config.emailUser : (process.env.DEFAULT_FROM || envUser),
                emailPass: envPass,
                secure: process.env.SMTP_SECURE === '1'
            });
        }
        if (!config || !config.emailUser || !config.emailPass || !config.smtpHost) {
            return res.status(400).json({ success: false, error: 'Configuration email incomplète' });
        }
    }

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
        return res.status(400).json({ success: false, error: 'Aucun destinataire fourni' });
    }

    // Validate emails
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validRecipients = recipients.filter(r => r.email && emailRegex.test(r.email));

    if (validRecipients.length === 0) {
        return res.status(400).json({ success: false, error: 'Aucun email valide trouvé parmi les destinataires' });
    }
    
        if (validRecipients.length > MAX_RECIPIENTS) {
            // reject overly large requests to avoid accidental huge sends
            return res.status(413).json({ success: false, error: `Nombre de destinataires trop important (${validRecipients.length}). La limite est de ${MAX_RECIPIENTS}.` });
        }

    try {

        let transporter = null;
        if (!sendgrid) {
            transporter = nodemailer.createTransport({
                host: config.smtpHost,
                port: config.smtpPort || 587,
                secure: !!config.secure || false,
                auth: { user: config.emailUser, pass: config.emailPass }
            });

            // Verify transport
            await transporter.verify();
        }

        const results = [];

        // Check user quota
        if (user) {
            const sentLastHour = await db.countSendsLastHour(user.id);
            const allowed = user.quota_hour || 100;
            if (sentLastHour + validRecipients.length > allowed) {
                return res.status(429).json({ success: false, error: 'Quota horaire dépassé' });
            }
        }

        // Send in batches to avoid spam filters and manage large volumes
        totalEmails = validRecipients.length;
        console.log(`📧 Début d'envoi de ${totalEmails} emails...`);
        
        // Traitement par lots de 50 emails avec pause entre les lots
        const BATCH_SIZE = 50;
        const batches = [];
        for (let i = 0; i < validRecipients.length; i += BATCH_SIZE) {
            batches.push(validRecipients.slice(i, i + BATCH_SIZE));
        }
        
        console.log(`📦 Traitement en ${batches.length} lots de ${BATCH_SIZE} emails`);
        
        for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
            const batch = batches[batchIndex];
            console.log(`📤 Envoi du lot ${batchIndex + 1}/${batches.length} (${batch.length} emails)`);
            
            for (const r of batch) {
            const mailOptions = {
                from: config.emailUser,
                to: r.email,
                subject: config.sujet || 'Message',
                text: (r.messageText) ? r.messageText : (config.messageText || ''),
                html: (r.messageHtml) ? r.messageHtml : (config.messageHtml || ''),
                headers: {
                    'X-Priority': '3',
                    'Precedence': 'bulk',
                    'Reply-To': config.emailUser,
                    'List-Unsubscribe': `<mailto:${config.emailUser}?subject=unsubscribe>`,
                    'X-Spam-Check': '1',
                    'X-Content-Type-Options': 'nosniff',
                    'X-Frame-Options': 'DENY',
                    'X-MC-Important': 'false',
                    'X-MC-Track': 'false',
                    'X-Auto-Response-Suppress': 'All'
                }
            };

            try {
                if (sendgrid) {
                    const sgMsg = {
                        to: r.email,
                        from: config.emailUser,
                        subject: config.sujet || 'Message',
                        text: (r.messageText) ? r.messageText : (config.messageText || ''),
                        html: (r.messageHtml) ? r.messageHtml : (config.messageHtml || ''),
                        // Ajouter une copie à l'expéditeur pour Gmail "Envoyés"
                        cc: config.emailUser
                    };
                    const sgRes = await sendgrid.send(sgMsg);
                    const messageId = (sgRes && sgRes[0] && sgRes[0].headers && sgRes[0].headers['x-message-id']) || null;
                    results.push({ email: r.email, success: true, messageId });
                    sentEmails++;
                    if (user) await db.addLog(user.id, r.email, true, messageId, null);
                } else {
                    // Pour Nodemailer, ajouter une copie à l'expéditeur
                    mailOptions.cc = config.emailUser;
                    const info = await transporter.sendMail(mailOptions);
                    results.push({ email: r.email, success: true, messageId: info.messageId });
                    sentEmails++;
                    if (user) await db.addLog(user.id, r.email, true, info.messageId, null);
                }
                // Délai optimisé pour éviter le spam (1-2 secondes entre emails)
                const delay = Math.random() * 1000 + 1000; // 1-2 secondes aléatoires
                await new Promise(res => setTimeout(res, delay));
            } catch (err) {
                console.error('Erreur envoi bulk pour', r.email, err && err.message);
                results.push({ email: r.email, success: false, error: err && err.message });
                failedEmails++;
                if (user) await db.addLog(user.id, r.email, false, null, err && err.message);
            }
            }
            
            // Pause entre les lots pour éviter le spam (5-10 secondes)
            if (batchIndex < batches.length - 1) {
                const batchDelay = Math.random() * 5000 + 5000; // 5-10 secondes
                console.log(`⏳ Pause entre lots: ${Math.round(batchDelay/1000)}s`);
                await new Promise(res => setTimeout(res, batchDelay));
            }
        }

        // Rapport final avec statistiques détaillées
        const successRate = totalEmails > 0 ? ((sentEmails / totalEmails) * 100).toFixed(2) : 0;
        const estimatedTime = Math.round((totalEmails * 1.5) / 60); // Estimation en minutes
        
        console.log(`📊 RAPPORT FINAL: ${totalEmails} emails traités, ${sentEmails} envoyés, ${failedEmails} échecs`);
        console.log(`📈 Taux de succès: ${successRate}% | Temps estimé: ${estimatedTime}min`);
        
        res.json({ 
            success: true, 
            results,
            summary: {
                total: totalEmails,
                sent: sentEmails,
                failed: failedEmails,
                successRate: parseFloat(successRate),
                estimatedTime: estimatedTime
            }
        });
    } catch (error) {
        console.error('Erreur bulk-send:', error && error.message);
        res.status(500).json({ success: false, error: 'Erreur lors de l\'envoi en masse' });
    }
});

// Get current user's template
app.get('/api/template', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const cookieToken = req.cookies && req.cookies.hyperemail_token;
    const tokenToUse = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || cookieToken;
    if (!tokenToUse) return res.status(401).json({ success: false, error: 'Authentification requise' });
    try {
        const payload = jwt.verify(tokenToUse, process.env.JWT_SECRET || 'change-me');
        const user = await db.getUserById(payload.sub);
        if (!user) return res.status(404).json({ success: false, error: 'Utilisateur non trouvé' });
        const tpl = await db.getTemplate(user.id);
        return res.json({ success: true, template: tpl || null });
    } catch (err) {
        return res.status(401).json({ success: false, error: 'Token invalide' });
    }
});

// Save template (from, sujet, message)
app.post('/api/template', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const cookieToken = req.cookies && req.cookies.hyperemail_token;
    const tokenToUse = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || cookieToken;
    if (!tokenToUse) return res.status(401).json({ success: false, error: 'Authentification requise' });
    try {
        const payload = jwt.verify(tokenToUse, process.env.JWT_SECRET || 'change-me');
        const user = await db.getUserById(payload.sub);
        if (!user) return res.status(404).json({ success: false, error: 'Utilisateur non trouvé' });
        const { from, sujet, message } = req.body;
        if (!from || !sujet || !message) return res.status(400).json({ success: false, error: 'from/sujet/message requis' });
        await db.saveTemplate(user.id, from, sujet, message);
        return res.json({ success: true });
    } catch (err) {
        return res.status(401).json({ success: false, error: 'Token invalide' });
    }
});

// Upload pending list (rows: array of {email,phone,address,source,nom}) and optional mode/name
app.post('/api/pending-list', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const cookieToken = req.cookies && req.cookies.hyperemail_token;
    const tokenToUse = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || cookieToken;
    const providedApiKey = req.headers['x-api-key'];
    let userId = null;
    try {
        if (tokenToUse) {
            const payload = jwt.verify(tokenToUse, process.env.JWT_SECRET || 'change-me');
            const user = await db.getUserById(payload.sub);
            if (!user) return res.status(404).json({ success: false, error: 'Utilisateur non trouvé' });
            userId = user.id;
        } else if (process.env.API_KEY && providedApiKey && providedApiKey === process.env.API_KEY) {
            userId = await ensureApiUser();
            if (!userId) return res.status(500).json({ success: false, error: 'API user indisponible' });
        } else {
            return res.status(401).json({ success: false, error: 'Authentification requise' });
        }
    const { mode, name, rows } = req.body;
    if (!rows || !Array.isArray(rows) || rows.length === 0) return res.status(400).json({ success: false, error: 'Rows requis' });
    if (rows.length > MAX_RECIPIENTS) return res.status(413).json({ success: false, error: `Taille de la liste trop importante (${rows.length}). La limite est de ${MAX_RECIPIENTS}.` });
        const listId = await db.createPendingList(userId, mode || 'manual', name || null);
        for (const r of rows) {
            await db.addPendingRecipient(listId, r.email || null, r.phone || null, r.address || null, r.source || null, r.nom || null);
        }

        // If template exists, trigger immediate send using template via internal POST to /api/bulk-send
        // Auto-send is enabled for both 'mairie' and 'autres' modes per user request
        const template = await db.getTemplate(userId);
        const m = mode ? String(mode).toLowerCase() : '';
        const shouldAutoSend = (m === 'mairie' || m === 'autres');
        if (template && shouldAutoSend) {
                    const recipients = await db.getRecipientsForList(listId);
                // enforce server-side cap as well
                if (recipients.length > MAX_RECIPIENTS) {
                    console.warn(`Auto-send aborted: list ${listId} has ${recipients.length} recipients > ${MAX_RECIPIENTS}`);
                } else {
                    const payloadToSend = {
                        config: { emailUser: template.from_email, emailPass: null, smtpHost: null },
                        recipients: recipients.map(r => ({ email: r.email }))
                    };
            // Use global fetch if available (Node 18+), otherwise try to require node-fetch
            let fetchFn = (typeof fetch === 'function') ? fetch : null;
            if (!fetchFn) {
                try { fetchFn = require('node-fetch'); } catch (e) { fetchFn = null; }
            }
            if (fetchFn) {
                try {
                    await fetchFn(`http://localhost:${PORT}/api/bulk-send`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tokenToUse }, body: JSON.stringify(payloadToSend) });
                    await db.markListSent(listId);
                    console.log(`Auto-send: liste ${listId} envoyée automatiquement (mode=${mode})`);
                } catch (e) {
                    console.warn('Envoi automatique échoué:', e && e.message);
                }
            } else {
                console.warn('Fetch non disponible: envoi automatique impossible pour la liste', listId);
            }
        }
        } else if (template && !shouldAutoSend) {
            console.log(`Auto-send skipped for list ${listId} (mode=${mode}). Only 'mairie' lists are auto-sent.`);
        }

        return res.json({ success: true, listId });
    } catch (err) {
        return res.status(401).json({ success: false, error: 'Token invalide' });
    }
});

// List pending lists for authenticated user
app.get('/api/pending-lists', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const cookieToken = req.cookies && req.cookies.hyperemail_token;
    const tokenToUse = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || cookieToken;
    const providedApiKey = req.headers['x-api-key'];
    try {
        if (tokenToUse) {
            const payload = jwt.verify(tokenToUse, process.env.JWT_SECRET || 'change-me');
            const lists = await db.getPendingListsForUser(payload.sub);
            return res.json({ success: true, lists });
        }
        if (process.env.API_KEY && providedApiKey && providedApiKey === process.env.API_KEY) {
            const apiUserId = await ensureApiUser();
            const lists = await db.getPendingListsForUser(apiUserId);
            return res.json({ success: true, lists });
        }
        return res.status(401).json({ success: false, error: 'Authentification requise' });
    } catch (e) {
        return res.status(401).json({ success: false, error: 'Token invalide' });
    }
});

// Download a pending list as CSV
app.get('/api/pending-list/:id/download', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const cookieToken = req.cookies && req.cookies.hyperemail_token;
    const tokenToUse = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || cookieToken;
    const providedApiKey = req.headers['x-api-key'];
    try {
        const listId = parseInt(req.params.id, 10);
        const list = await db.getPendingListById(listId);
        if (!list) return res.status(404).json({ success: false, error: 'Liste non trouvée' });
        if (tokenToUse) {
            const payload = jwt.verify(tokenToUse, process.env.JWT_SECRET || 'change-me');
            if (list.user_id !== payload.sub) return res.status(403).json({ success: false, error: 'Accès refusé' });
        } else if (process.env.API_KEY && providedApiKey && providedApiKey === process.env.API_KEY) {
            const apiUserId = await ensureApiUser();
            if (list.user_id !== apiUserId) return res.status(403).json({ success: false, error: 'Accès refusé' });
        } else {
            return res.status(401).json({ success: false, error: 'Authentification requise' });
        }
        const recipients = await db.getRecipientsForList(listId);
        // convert to CSV
        const headers = ['email','phone','address','source','nom'];
        const lines = [headers.join(',')];
        for (const r of recipients) {
            const line = headers.map(h => '"' + ((r[h]||'') + '').replace(/"/g,'""') + '"').join(',');
            lines.push(line);
        }
        const csv = lines.join('\n');
        res.setHeader('Content-Disposition', `attachment; filename="pending_list_${listId}.csv"`);
        res.setHeader('Content-Type', 'text/csv');
        return res.send(csv);
    } catch (e) {
        return res.status(401).json({ success: false, error: 'Token invalide' });
    }
});

// Delete a pending list
app.delete('/api/pending-list/:id', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const cookieToken = req.cookies && req.cookies.hyperemail_token;
    const tokenToUse = (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) || cookieToken;
    const providedApiKey = req.headers['x-api-key'];
    try {
        const listId = parseInt(req.params.id, 10);
        const list = await db.getPendingListById(listId);
        if (!list) return res.status(404).json({ success: false, error: 'Liste non trouvée' });
        if (tokenToUse) {
            const payload = jwt.verify(tokenToUse, process.env.JWT_SECRET || 'change-me');
            if (list.user_id !== payload.sub) return res.status(403).json({ success: false, error: 'Accès refusé' });
        } else if (process.env.API_KEY && providedApiKey && providedApiKey === process.env.API_KEY) {
            const apiUserId = await ensureApiUser();
            if (list.user_id !== apiUserId) return res.status(403).json({ success: false, error: 'Accès refusé' });
        } else {
            return res.status(401).json({ success: false, error: 'Authentification requise' });
        }
        await db.deletePendingList(listId);
        return res.json({ success: true });
    } catch (e) {
        return res.status(401).json({ success: false, error: 'Token invalide' });
    }
});

// API pour tester la connexion
app.post('/api/test-connection', async (req, res) => {
    const { config } = req.body;
    
    if (sendgrid) {
        // If SendGrid is configured server-side, the key presence is already the verification
        if (!process.env.SENDGRID_API_KEY) return res.status(500).json({ success: false, error: 'SendGrid non configuré' });
        return res.json({ success: true, message: 'SendGrid configuré sur le serveur' });
    }

    if (!config || !config.emailUser || !config.emailPass || !config.smtpHost) {
        return res.status(400).json({ success: false, error: 'Configuration incomplète' });
    }

    try {
        const transporter = nodemailer.createTransport({
            host: config.smtpHost,
            port: 587,
            secure: false,
            auth: {
                user: config.emailUser,
                pass: config.emailPass,
            },
        });
        await transporter.verify();
        res.json({ success: true, message: 'Connexion réussie au serveur SMTP' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Erreur de connexion au serveur SMTP' });
    }
});

// Health check for readiness/liveness probes
app.get('/health', (req, res) => {
    res.json({ success: true, status: 'ok', time: new Date().toISOString() });
});

// Gestion des erreurs 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Route non trouvée'
    });
});

// Gestion globale des erreurs
app.use((err, req, res, next) => {
    console.error('Erreur serveur:', err.stack);
    res.status(500).json({
        success: false,
        error: 'Erreur interne du serveur'
    });
});

// Démarrer le serveur
if (require.main === module) {
    app.listen(PORT, () => {
            console.log('╔════════════════════════════════════════════╗');
            console.log('║     HYPEREMAIL - Serveur démarré           ║');
            console.log('╚════════════════════════════════════════════╝');
            console.log('');
            console.log(`🚀 Serveur en cours d'exécution sur http://localhost:${PORT}`);
            console.log('');
            console.log('📧 Ouvrez votre navigateur et accédez à l\'interface');
            console.log('');
            console.log('Pour arrêter le serveur, appuyez sur Ctrl+C');
            console.log('');
    });
}

module.exports = app;

// Create admin user at startup if missing
(async () => {
    try {
        // Only auto-create an admin if both ADMIN_EMAIL and ADMIN_PASS are explicitly provided
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPass = process.env.ADMIN_PASS;
        if (!adminEmail || !adminPass) {
            console.log('No ADMIN_EMAIL/ADMIN_PASS provided — skipping automatic admin creation.');
        } else {
            const existing = await db.getUserByEmail(adminEmail);
            if (!existing) {
                const hash = await bcrypt.hash(adminPass, 10);
                const id = await db.createUser(adminEmail, hash);
                try { await db.setAdmin(id); } catch (e) { }
                console.log('Admin user created:', adminEmail);
            } else {
                try { await db.setAdmin(existing.id); } catch (e) { }
                console.log('Admin privileges ensured for:', adminEmail);
            }
        }
    } catch (err) {
        console.error('Erreur lors de la création de l\'admin:', err && err.message);
    }
})();

// Start the server if this file is run directly
if (require.main === module) {
    const server = app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on port ${PORT}`);
        
        // Déterminer l'URL du serveur en fonction de l'environnement
        const isRailway = process.env.RAILWAY_STATIC_URL || process.env.RAILWAY_PUBLIC_DOMAIN;
        if (isRailway) {
            console.log(`Railway detected! Your app should be available at:`);
            if (process.env.RAILWAY_STATIC_URL) {
                console.log(`- ${process.env.RAILWAY_STATIC_URL}`);
            }
            if (process.env.RAILWAY_PUBLIC_DOMAIN) {
                console.log(`- https://${process.env.RAILWAY_PUBLIC_DOMAIN}`);
            }
            console.log(`If you don't see a URL, check your Railway dashboard.`);
        } else {
            console.log(`Server URL: http://localhost:${PORT}`);
        }
    }).on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            // Si le port est déjà utilisé, essayer un autre port
            console.log(`Port ${PORT} déjà utilisé, tentative avec un autre port...`);
            const newPort = parseInt(PORT) + 1;
            app.listen(newPort, '0.0.0.0', () => {
                console.log(`Server running on port ${newPort}`);
                console.log(`Server URL: http://localhost:${newPort}`);
            });
        } else {
            console.error('Erreur lors du démarrage du serveur:', err);
        }
    });
}

// Export the application
module.exports = app;
