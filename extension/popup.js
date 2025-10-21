// --- Notification popup/toast ---
function showNotification(message, type = 'info', duration = 4000) {
  let notif = document.createElement('div');
  notif.className = 'hyperemail-toast ' + type;
  notif.textContent = message;
  notif.style.position = 'fixed';
  notif.style.bottom = '30px';
  notif.style.right = '30px';
  notif.style.zIndex = '9999';
  notif.style.background = type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#333';
  notif.style.color = '#fff';
  notif.style.padding = '16px 24px';
  notif.style.borderRadius = '8px';
  notif.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
  notif.style.fontSize = '1rem';
  notif.style.opacity = '0.95';
  document.body.appendChild(notif);
  setTimeout(() => { notif.remove(); }, duration);
}
const statusEl = document.getElementById('status');
const sujetEl = document.getElementById('sujet');
const messageEl = document.getElementById('message');
// API key handled internally
const INTERNAL_API_KEY = 'HYPEREMAIL123';
const INTERNAL_JWT_SECRET = '123HYPEREMAIL';
const uploadSendBtn = document.getElementById('uploadSendBtn');
const downloadBtn = document.getElementById('downloadBtn');
const csvLocalEl = document.getElementById('csvLocal');
const selectCsvBtn = document.getElementById('selectCsvBtn');
const selectedCsvName = document.getElementById('selectedCsvName');
const stopScrapBtn = document.getElementById('stopScrap');
const serverSelectEl = document.getElementById('serverSelect');
const connectionStatusEl = document.getElementById('connectionStatus');

// Token d'authentification (peut être null si pas d'authentification)
let authToken = null;

// Charger le token depuis le stockage local
chrome.storage.local.get(['authToken'], function(result) {
  if (result.authToken) {
    authToken = result.authToken;
  }
});

// URLs des serveurs
const SERVER_URLS = {
  local: 'http://localhost:3001',
  railway: 'https://emailhyper-production.up.railway.app'
};

// Fonction pour obtenir l'URL du serveur actuel
function getServerUrl() {
  return SERVER_URLS[serverSelectEl.value] || SERVER_URLS.local;
}

// Vérifier la connexion au serveur sélectionné
async function checkServerConnection() {
  const serverUrl = getServerUrl();
  connectionStatusEl.textContent = "Vérification...";
  connectionStatusEl.style.color = "orange";
  
  try {
    const response = await fetch(`${serverUrl}/api/health`, { 
      method: 'GET',
      headers: { 'x-api-key': INTERNAL_API_KEY }
    });
    
    if (response.ok) {
      connectionStatusEl.textContent = "Connecté";
      connectionStatusEl.style.color = "green";
      return true;
    } else {
      connectionStatusEl.textContent = "Non connecté";
      connectionStatusEl.style.color = "red";
      return false;
    }
  } catch (error) {
    connectionStatusEl.textContent = "Erreur de connexion";
    connectionStatusEl.style.color = "red";
    console.error("Erreur de connexion:", error);
    return false;
  }
}

// Événement de changement de serveur
if (serverSelectEl) {
  serverSelectEl.addEventListener('change', checkServerConnection);
  
  // Charger la préférence de serveur depuis le stockage local
  chrome.storage.local.get(['serverPreference'], function(result) {
    if (result.serverPreference) {
      serverSelectEl.value = result.serverPreference;
    }
    // Vérifier la connexion au démarrage
    checkServerConnection();
  });
  
  // Sauvegarder la préférence de serveur
  serverSelectEl.addEventListener('change', function() {
    chrome.storage.local.set({serverPreference: serverSelectEl.value});
  });
}

console.log('Stop button found:', stopScrapBtn);
// Better CSV picker UX
if (selectCsvBtn && csvLocalEl && selectedCsvName) {
  selectCsvBtn.addEventListener('click', () => csvLocalEl.click());
  csvLocalEl.addEventListener('change', () => {
    const f = csvLocalEl.files && csvLocalEl.files[0];
    selectedCsvName.textContent = f ? f.name : 'Aucun fichier';
  });
}
const domainsEl = document.getElementById('domains');
// Server lists enabled via API key (no login)
const serverListsEl = document.getElementById('serverLists');
async function loadServerLists() {
  if (!serverListsEl) return;
  try {
    const serverUrl = getServerUrl();
    const resp = await fetch(`${serverUrl}/api/pending-lists`, { headers: { 'x-api-key': INTERNAL_API_KEY } });
    const j = await resp.json();
    if (!j.success) { serverListsEl.innerHTML = '<em>Erreur chargement listes</em>'; return; }
    const lists = j.lists || [];
    if (lists.length === 0) { serverListsEl.innerHTML = '<em>Aucune liste enregistrée</em>'; return; }
    serverListsEl.innerHTML = '';
    for (const l of lists) {
      const row = document.createElement('div');
      row.style.display = 'flex'; row.style.justifyContent = 'space-between'; row.style.alignItems = 'center'; row.style.padding = '6px 0';
      row.innerHTML = `<div style="flex:1">[${l.mode}] ${l.name || 'Sans nom'} - ${new Date(l.created_at).toLocaleString()}</div>`;
      const actions = document.createElement('div');
      const dl = document.createElement('button'); dl.textContent = 'Télécharger'; dl.style.marginRight = '6px';
      dl.addEventListener('click', () => downloadList(l.id, l.name || `pending_${l.id}.csv`));
      const del = document.createElement('button'); del.textContent = 'Supprimer'; del.style.background = '#ff6b6b'; del.style.color='#fff';
      del.addEventListener('click', () => deleteList(l.id));
      actions.appendChild(dl); actions.appendChild(del);
      row.appendChild(actions);
      serverListsEl.appendChild(row);
    }
  } catch (e) {
    serverListsEl.innerHTML = '<em>Erreur: ' + (e.message || '') + '</em>';
  }
}

async function downloadList(id, fallbackName) {
  try {
    const serverUrl = getServerUrl();
    const resp = await fetch(`${serverUrl}/api/pending-list/${id}/download`, { headers: { 'x-api-key': INTERNAL_API_KEY } });
    if (!resp.ok) { statusEl.textContent = 'Erreur téléchargement'; return; }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    chrome.downloads.download({ url, filename: fallbackName }, () => { statusEl.textContent = 'Téléchargement lancé'; });
  } catch (e) { statusEl.textContent = 'Erreur téléchargement: ' + e.message; }
}

async function deleteList(id) {
  if (!confirm('Supprimer cette liste ? Cette action est irréversible.')) return;
  try {
    const serverUrl = getServerUrl();
    const resp = await fetch(`${serverUrl}/api/pending-list/${id}`, { method: 'DELETE', headers: { 'x-api-key': INTERNAL_API_KEY } });
    const j = await resp.json();
    if (j.success) { statusEl.textContent = 'Liste supprimée'; loadServerLists(); }
    else statusEl.textContent = 'Erreur suppression';
  } catch (e) { statusEl.textContent = 'Erreur suppression: ' + e.message; }
}

// initial load
loadServerLists();

// Global flag to track scraping state
let isScraping = false;
let scrapedCount = 0;
let sentCount = 0;

async function runScrape(mode){
  if (isScraping) {
    statusEl.textContent = 'Scraping déjà en cours...';
    return;
  }
  
  isScraping = true;
  scrapedCount = 0;
  sentCount = 0;
  statusEl.textContent = 'Lancement du script de scraping...';
  
  // Show stop button, hide scrape buttons
  if (stopScrapBtn) {
    stopScrapBtn.style.display = 'block';
    stopScrapBtn.style.visibility = 'visible';
  }
  const mairieBtn = document.getElementById('mairie');
  const autresBtn = document.getElementById('autres');
  if (mairieBtn) mairieBtn.style.display = 'none';
  if (autresBtn) autresBtn.style.display = 'none';
  
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if(!tab || !tab.id){
    statusEl.textContent = 'Aucun onglet actif trouvé.';
    resetScrapingUI();
    return;
  }

  // Inject content script to extract data
  try{
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['contentScript.js']
    });

    // Récupérer l'état de la checkbox deepScrape
    const deepScrapeCheckbox = document.getElementById('deepScrape');
    const deepScrape = deepScrapeCheckbox ? deepScrapeCheckbox.checked : false;
    
    // Send a message to content script to start scraping
    chrome.tabs.sendMessage(tab.id, { action: 'scrape', mode, deepScrape }, (response) => {
      if (!isScraping) {
        statusEl.textContent = 'Scraping arrêté par l\'utilisateur.';
        return;
      }
      
      if(chrome.runtime.lastError){
        statusEl.textContent = 'Erreur: ' + chrome.runtime.lastError.message;
        resetScrapingUI();
        return;
      }
      if(!response){
        statusEl.textContent = 'Aucune réponse du script.';
        resetScrapingUI();
        return;
      }

      const { data, filename, originalCount, truncated } = response;
      if(!data || data.length === 0){
        statusEl.textContent = 'Aucun élément trouvé.';
        resetScrapingUI();
        return;
      }

      scrapedCount = data.length;
      statusEl.textContent = `✅ ${scrapedCount} éléments scrapés. Envoi en cours...`;

      // If authenticated, upload to server as pending list; otherwise download CSV
      if (truncated) {
        statusEl.textContent = `⚠️ Attention: ${originalCount} adresses trouvées, ${scrapedCount} exportées (limite). Envoi en cours...`;
      }

      if (authToken) {
        const rows = data.map(d => ({ email: d.email, phone: d.phone||'', address: d.address||'', source: d.source||'', nom: d.nom||'' }));
        const serverUrl = getServerUrl();
        fetch(`${serverUrl}/api/pending-list`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken }, body: JSON.stringify({ mode, name: filename, rows }) })
          .then(r => r.json())
          .then(j => {
            if (j.success) {
              // Si la liste a été créée, on peut maintenant l'envoyer
              if (j.listId) {
                statusEl.textContent = `📤 Liste créée (ID: ${j.listId}). Envoi des emails...`;
                // Déclencher l'envoi en masse
                return fetch(`${serverUrl}/api/bulk-send`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                  body: JSON.stringify({
                    config: {
                      emailUser: 'francedemocratie2@gmail.com',
                      sujet: sujetEl.value,
                      messageHtml: messageEl.value.replace(/\n/g, '<br>'),
                      messageText: messageEl.value
                    },
                    recipients: rows
                  })
                });
              } else {
                sentCount = scrapedCount;
                statusEl.textContent = `✅ TERMINÉ: ${scrapedCount} éléments scrapés, ${sentCount} emails envoyés`;
                resetScrapingUI();
                return Promise.resolve();
              }
            } else {
              statusEl.textContent = `❌ Erreur serveur: ${j.error || ''} (${scrapedCount} éléments scrapés, 0 envoyés)`;
              resetScrapingUI();
              return Promise.resolve();
            }
          })
          .then(sendResponse => {
            if (sendResponse && sendResponse.ok) {
              return sendResponse.json();
            }
            return null;
          })
          .then(sendResult => {
            if (sendResult && sendResult.summary) {
              sentCount = sendResult.summary.sent;
              const failed = sendResult.summary.failed;
              const successRate = sendResult.summary.successRate || 0;
              const estimatedTime = sendResult.summary.estimatedTime || 0;
              statusEl.textContent = `✅ TERMINÉ: ${scrapedCount} éléments scrapés, ${sentCount} emails envoyés (${successRate}% succès)${failed > 0 ? `, ${failed} échecs` : ''}${estimatedTime > 0 ? ` | Temps: ${estimatedTime}min` : ''}`;
            } else if (sentCount === 0) {
              statusEl.textContent = `✅ TERMINÉ: ${scrapedCount} éléments scrapés, ${sentCount} emails envoyés`;
            }
            resetScrapingUI();
          })
          .catch(err => { 
            statusEl.textContent = `❌ Erreur upload: ${err.message} (${scrapedCount} éléments scrapés, 0 envoyés)`; 
            resetScrapingUI();
          });
      } else {
        // Convert to CSV and download
        const csv = toCSV(data);
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        chrome.downloads.download({ url, filename }, () => {
          statusEl.textContent = `✅ CSV téléchargé: ${filename} (${scrapedCount} éléments)`;
          resetScrapingUI();
        });
      }
    });
  }catch(err){
    statusEl.textContent = 'Erreur d\'injection: ' + err.message;
    resetScrapingUI();
  }
}

function resetScrapingUI() {
  isScraping = false;
  if (stopScrapBtn) {
    stopScrapBtn.style.display = 'none';
    stopScrapBtn.style.visibility = 'hidden';
  }
  const mairieBtn = document.getElementById('mairie');
  const autresBtn = document.getElementById('autres');
  if (mairieBtn) mairieBtn.style.display = 'block';
  if (autresBtn) autresBtn.style.display = 'block';
}

function toCSV(rows){
  const headers = ['email','phone','address','source'];
  const lines = [headers.join(',')];
  for(const r of rows){
    const line = headers.map(h => '"' + ((r[h]||'').replace(/"/g,'""')) + '"').join(',');
    lines.push(line);
  }
  return lines.join('\n');
}

document.getElementById('mairie').addEventListener('click', ()=> runScrape('mairie'));
document.getElementById('autres').addEventListener('click', ()=> runScrape('autres'));

// Stop scraping button
if (stopScrapBtn) {
  stopScrapBtn.addEventListener('click', () => {
    isScraping = false;
    statusEl.textContent = `🛑 ARRÊTÉ: ${scrapedCount} éléments scrapés, ${sentCount} emails envoyés`;
    resetScrapingUI();
  });
}

downloadBtn.addEventListener('click', async () => {
  // trigger a scrape then download the CSV (reuse runScrape behavior)
  statusEl.textContent = 'Génération du CSV...';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['contentScript.js'] });
  chrome.tabs.sendMessage(tab.id, { action: 'scrape', mode: 'mairie' }, (response) => {
    if (!response || !response.data) { statusEl.textContent = 'Aucun résultat pour le CSV.'; return; }
    const csv = toCSV(response.data);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const filename = response.filename || 'export.csv';
    chrome.downloads.download({ url, filename }, () => { statusEl.textContent = 'CSV téléchargé: ' + filename; });
  });
});

uploadSendBtn.addEventListener('click', async () => {
    // If a local CSV file was chosen, upload it directly
    const localFile = csvLocalEl.files && csvLocalEl.files[0];
    if (localFile) {
      statusEl.textContent = 'Lecture du fichier local...';
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const content = e.target.result;
          // parse simple CSV into recipients
          const lines = content.split(/\r?\n/).filter(l => l.trim() !== '');
          const headers = lines[0].split(',').map(h => h.trim());
          const rows = [];
          for (let i = 1; i < lines.length; i++) {
            const vals = lines[i].split(',');
            if (vals.length === headers.length) {
              const row = {};
              headers.forEach((h, idx) => row[h] = (vals[idx] || '').trim());
              rows.push(row);
            }
          }
          const recipients = rows.map(r => ({ email: r.email, messageText: r.message || undefined }));
          await sendToServer(recipients);
        } catch (err) {
          statusEl.textContent = 'Erreur lecture CSV: ' + err.message;
        }
      };
      reader.readAsText(localFile);
      return;
    }

    statusEl.textContent = 'Récupération des données depuis l\'onglet...';
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['contentScript.js'] });
    const domains = (domainsEl.value || '').split(',').map(d => d.trim()).filter(Boolean);
    chrome.tabs.sendMessage(tab.id, { action: 'scrape', mode: 'mairie', domains }, async (response) => {
      if (!response || !response.data || response.data.length === 0) { statusEl.textContent = 'Aucun destinataire trouvé.'; return; }
      const recipients = response.data.map(r => ({ email: r.email, messageText: messageEl.value || undefined }));
      await sendToServer(recipients);
    });
});

  async function sendToServer(recipients) {
    statusEl.textContent = `Envoi de ${recipients.length} destinataires au serveur...`;
    const payload = {
      config: {
        emailUser: emailUserEl.value.trim(),
        emailPass: emailPassEl.value.trim(),
        smtpHost: smtpHostEl.value.trim() || 'smtp.gmail.com',
        smtpPort: parseInt(smtpPortEl.value, 10) || 587,
        sujet: sujetEl.value || 'Message',
        messageText: messageEl.value || ''
      },
      recipients
    };

    try {
      const serverUrl = getServerUrl();
      const headers = { 'Content-Type': 'application/json', 'x-api-key': INTERNAL_API_KEY };
      if (authToken) headers['Authorization'] = 'Bearer ' + authToken;
      const resp = await fetch(`${serverUrl}/api/bulk-send`, { method: 'POST', headers, body: JSON.stringify(payload) });
      const result = await resp.json();
      if (result.success) statusEl.textContent = `Envoi terminé: ${result.results.length} tentatives`;
      else statusEl.textContent = 'Erreur serveur: ' + (result.error || 'inconnue');
    } catch (err) {
      statusEl.textContent = 'Erreur lors de l\'appel serveur: ' + err.message;
    }
  }

// Écouter les messages du contentScript pour mettre à jour le statut
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'updateStatus' && msg.status) {
    if (statusEl) {
      statusEl.textContent = msg.status;
    }
  }
});
