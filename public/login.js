// login.js
const emailEl = document.getElementById('emailLogin');
const passEl = document.getElementById('passLogin');
const submit = document.getElementById('loginSubmit');
const status = document.getElementById('loginStatus');

let supabase = null;

async function getConfig() {
  try {
    const r = await fetch('/config');
    const c = await r.json();
    return c;
  } catch (e) { return { supabaseUrl: null, supabaseAnonKey: null }; }
}

async function ensureSupabase() {
  if (supabase) return supabase;
  const cfg = await getConfig();
  if (cfg && cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase) {
    supabase = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  }
  return supabase;
}

submit.addEventListener('click', async () => {
  const email = emailEl.value.trim();
  const pass = passEl.value.trim();
  if (!email || !pass) { status.textContent = 'Email et mot de passe requis'; return; }

  const sb = await ensureSupabase();
  if (sb) {
    // Supabase sign-in
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) { status.textContent = 'Erreur: ' + (error.message || 'auth'); return; }
      const access = data && data.session && data.session.access_token;
      if (!access) { status.textContent = 'Session invalide'; return; }
      document.cookie = `hyperemail_token=${access}; path=/; samesite=strict`;
      window.location.href = '/';
    } catch (e) {
      status.textContent = 'Erreur: ' + e.message;
    }
  } else {
    // Fallback local login
    try {
      const resp = await fetch('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) });
      const j = await resp.json();
      if (j.success && j.token) {
        document.cookie = `hyperemail_token=${j.token}; path=/; samesite=strict`;
        window.location.href = '/';
      } else {
        status.textContent = 'Erreur: ' + (j.error || 'inconnue');
      }
    } catch (err) { status.textContent = 'Erreur: ' + err.message; }
  }
});

// Toggle password visibility
const toggleBtn = document.getElementById('togglePass');
if (toggleBtn) {
  toggleBtn.addEventListener('click', () => {
    const pass = document.getElementById('passLogin');
    const icon = toggleBtn.querySelector('i');
    if (pass.type === 'password') {
      pass.type = 'text';
      icon.classList.remove('fa-eye');
      icon.classList.add('fa-eye-slash');
    } else {
      pass.type = 'password';
      icon.classList.remove('fa-eye-slash');
      icon.classList.add('fa-eye');
    }
  });
}
