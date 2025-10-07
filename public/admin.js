// admin.js - simple admin UI
const usersList = document.getElementById('usersList');
const logsList = document.getElementById('logsList');

async function fetchMe() {
  try {
    const resp = await fetch('/auth/me');
    const j = await resp.json();
    if (!j.success) { window.location.href = '/login'; return; }
    if (!j.user.is_admin) { document.body.innerHTML = '<h2>Accès refusé</h2>'; return; }
  } catch (err) { window.location.href = '/login'; }
}

async function loadUsers() {
  usersList.innerHTML = 'Chargement...';
  const resp = await fetch('/admin/users');
  const j = await resp.json();
  if (!j.success) { usersList.innerHTML = 'Erreur chargement'; return; }
  const rows = j.users.map(u => `<div style="padding:10px;border-bottom:1px solid rgba(255,255,255,0.03)"><strong>${u.email}</strong> - quota: <input data-id="${u.id}" class="quotaInput" value="${u.quota_hour}" style="width:80px" /> <button data-id="${u.id}" class="setQuota">Mettre à jour</button> ${u.is_admin?'<span style="color:#10b981">ADMIN</span>':''}</div>`).join('');
  usersList.innerHTML = rows;
  document.querySelectorAll('.setQuota').forEach(btn => btn.addEventListener('click', async (e)=>{
    const id = e.target.dataset.id; const input = document.querySelector(`.quotaInput[data-id=\"${id}\"]`);
    const q = parseInt(input.value,10); if (!Number.isInteger(q)) return alert('Quota invalide');
    await fetch(`/admin/user/${id}/quota`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ quota: q }) });
    alert('Mis à jour');
  }));
}

async function loadLogs() {
  logsList.innerHTML = 'Chargement...';
  const resp = await fetch('/admin/logs');
  const j = await resp.json();
  if (!j.success) { logsList.innerHTML = 'Erreur chargement'; return; }
  const rows = j.logs.map(l => `<div style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.03)"><strong>${l.recipient_email}</strong> - ${l.success?'<span style="color:#10b981">OK</span>':'<span style="color:#ef4444">FAIL</span>'} - ${l.message_id||''} - ${new Date(l.created_at).toLocaleString()}</div>`).join('');
  logsList.innerHTML = rows;
}

(async ()=>{ await fetchMe(); await loadUsers(); await loadLogs(); })();

// Logout button
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    } catch (e) { /* ignore */ }
    document.cookie = 'hyperemail_token=; Max-Age=0; path=/';
    localStorage.removeItem('hyperemail.token');
    window.location.href = '/login';
  });
}
