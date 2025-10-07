#!/usr/bin/env node
/**
 * Background worker to send pending lists stored in DB.
 * - Polls for pending_lists where sent = false
 * - Processes lists in FIFO order
 * - For each list, fetches recipients and sends in chunks
 * - Uses SendGrid if SENDGRID_API_KEY is set, otherwise uses SMTP env vars
 *
 * Usage:
 *  $env:SMTP_USER='user' ; $env:SMTP_PASS='pass' ; node tools/worker_send_pending.js
 */

const db = require('../db');
const nodemailer = require('nodemailer');
let sendgrid = null;
if (process.env.SENDGRID_API_KEY) {
  sendgrid = require('@sendgrid/mail');
  sendgrid.setApiKey(process.env.SENDGRID_API_KEY);
}

const MAX_RECIPIENTS = parseInt(process.env.MAX_RECIPIENTS || '80000', 10);
const POLL_INTERVAL_MS = parseInt(process.env.POLL_INTERVAL_MS || '30000', 10);
const CHUNK_SIZE = parseInt(process.env.CHUNK_SIZE || '200', 10);
const RETRIES = parseInt(process.env.SEND_RETRIES || '2', 10);
const DELAY_MS = parseInt(process.env.DELAY_BETWEEN_EMAILS || process.env.DELAY_MS || '1500', 10);

const sanitizeText = (s) => (s || '').replace(/[<>]/g, '');

async function createSmtpTransport() {
  const host = process.env.SMTP_HOST || null;
  const user = process.env.SMTP_USER || null;
  const pass = process.env.SMTP_PASS || null;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = (process.env.SMTP_SECURE || 'false') === 'true';

  if (!host || !user || !pass) return null;
  const transporter = nodemailer.createTransport({ host, port, secure, auth: { user, pass } });
  try {
    await transporter.verify();
    console.log('SMTP transporter verified');
    return transporter;
  } catch (e) {
    console.warn('SMTP transporter verification failed:', e && e.message);
    return null;
  }
}

async function sendSingleEmail({ from, to, subject, text, html, transporter }) {
  if (sendgrid) {
    const msg = { to, from, subject, text, html };
    const res = await sendgrid.send(msg);
    // sendgrid returns an array with response headers in many SDK versions
    const messageId = (res && res[0] && res[0].headers && res[0].headers['x-message-id']) || null;
    return { success: true, messageId };
  }

  if (!transporter) throw new Error('No SMTP transporter available');
  const info = await transporter.sendMail({ from, to, subject, text, html });
  return { success: true, messageId: info.messageId };
}

async function sendWithRetries(opts) {
  let attempt = 0;
  while (attempt <= RETRIES) {
    try {
      return await sendSingleEmail(opts);
    } catch (e) {
      attempt++;
      if (attempt > RETRIES) return { success: false, error: e && e.message };
      const wait = 500 * Math.pow(2, attempt);
      console.warn(`Send attempt ${attempt} failed for ${opts.to}, retrying in ${wait}ms:`, e && e.message);
      await new Promise(r => setTimeout(r, wait));
    }
  }
}

async function processList(list) {
  try {
    const listId = list.id;
    const recipients = await db.getRecipientsForList(listId);
    if (!recipients || recipients.length === 0) {
      console.log(`List ${listId} empty, marking sent`);
      await db.markListSent(listId);
      return;
    }

    if (recipients.length > MAX_RECIPIENTS) {
      console.warn(`List ${listId} has ${recipients.length} recipients > MAX_RECIPIENTS (${MAX_RECIPIENTS}), skipping`);
      return;
    }

    const template = await db.getTemplate(list.user_id);

    const from = (template && template.from_email) || process.env.SEND_FROM || process.env.SMTP_USER;
    const subject = (template && template.sujet) || process.env.SEND_SUBJECT || 'Message';
    const message = (template && template.message) || process.env.SEND_MESSAGE || '';

    if (!from) {
      console.warn(`No from address for list ${listId}. Skipping.`);
      return;
    }

    const transporter = sendgrid ? null : await createSmtpTransport();
    if (!sendgrid && !transporter) {
      console.warn('No send method available (no SendGrid and SMTP not configured). Worker will retry later.');
      return;
    }

    // process recipients in chunks
    for (let i = 0; i < recipients.length; i += CHUNK_SIZE) {
      const chunk = recipients.slice(i, i + CHUNK_SIZE);
      console.log(`Processing list ${listId} chunk ${i}/${recipients.length}`);
      for (const r of chunk) {
        const to = r.email;
        if (!to) continue;
        const text = sanitizeText(message);
        const html = (message || '').replace(/\n/g, '<br>');
        const opts = { from, to, subject, text, html, transporter };
        const res = await sendWithRetries(opts);
        if (res.success) {
          await db.addLog(list.user_id || null, to, true, res.messageId || null, null);
        } else {
          await db.addLog(list.user_id || null, to, false, null, res.error || 'unknown');
        }
        // delay between sends
        await new Promise(rp => setTimeout(rp, DELAY_MS));
      }
    }

    await db.markListSent(listId);
    console.log(`List ${listId} processed and marked as sent`);
  } catch (e) {
    console.error('Error processing list', list && list.id, e && e.message);
  }
}

async function poll() {
  try {
    // fetch pending lists (not sent) - will use db.getPendingListsForUser? we need a function to list pending lists globally
    // The DB module exposes getPendingListsForUser, but not a global fetch. To avoid changing db, we'll attempt to fetch recent pending lists by calling getPendingListsForUser for admin user id 1 and scanning for sent=false
    // Safer approach: use admin route if DATABASE_URL present; but simpler: use db.getPendingListsForUser for all known users is not possible.

    // We'll try a best-effort: if db.getPendingListsForUser exists, we'll attempt to call it for user id 1..50 to find pending lists.
    // Better: the DB module for Postgres does not provide a global getPendingLists, but Supabase fallback also lacks it. To avoid DB edits, we'll query pending_lists via direct SQL if DATABASE_URL present.

    let pending = [];
    if (process.env.DATABASE_URL) {
      const { Client } = require('pg');
      const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
      await client.connect();
      const r = await client.query("SELECT * FROM pending_lists WHERE sent = false ORDER BY created_at ASC LIMIT 5");
      pending = r.rows || [];
      await client.end();
    } else {
      // Supabase fallback
      try {
        const { createClient } = require('@supabase/supabase-js');
        const SUPABASE_URL = process.env.SUPABASE_URL || null;
        const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE || process.env.SERVICE_ROLE || null;
        if (SUPABASE_URL && SUPABASE_SERVICE_ROLE) {
          const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, { auth: { persistSession: false } });
          const { data, error } = await supabase.from('pending_lists').select('*').eq('sent', false).order('created_at', { ascending: true }).limit(5);
          if (!error && data) pending = data;
        } else {
          console.warn('No DB global access available to poll pending lists');
        }
      } catch (e) {
        console.warn('Error connecting to Supabase for pending lists:', e && e.message);
      }
    }

    if (pending.length === 0) return;
    for (const list of pending) {
      await processList(list);
    }
  } catch (e) {
    console.error('Worker poll error:', e && e.message);
  }
}

(async function main(){
  console.log('Worker started: polling every', POLL_INTERVAL_MS, 'ms');
  while (true) {
    await poll();
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
  }
})();
