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
// État de l'application
let csvData = [];
let config = {
    emailUser: '',
    emailPass: '',
    smtpHost: 'smtp.gmail.com'
};

// auth token for API calls
let authToken = localStorage.getItem('hyperemail.token') || null;

// Charger config depuis localStorage si présente (ne touche pas au DOM)
(function loadConfig() {
    try {
        const saved = localStorage.getItem('hyperemail.config');
        if (saved) {
            const obj = JSON.parse(saved);
            config = Object.assign(config, obj);
        }
    } catch (err) {
        console.warn('Impossible de charger la configuration locale', err && err.message);
    }
})();

// Éléments DOM
const elements = {
    // emailUser and emailPass removed from UI per request
    smtpHost: document.getElementById('smtpHost'),
    customSmtpGroup: document.getElementById('customSmtpGroup'),
    customSmtp: document.getElementById('customSmtp'),
    uploadArea: document.getElementById('uploadArea'),
    csvFile: document.getElementById('csvFile'),
    fileInfo: document.getElementById('fileInfo'),
    fileName: document.getElementById('fileName'),
    fileSize: document.getElementById('fileSize'),
    removeFile: document.getElementById('removeFile'),
    previewSection: document.getElementById('previewSection'),
    emailPreview: document.getElementById('emailPreview'),
    sendBtn: document.getElementById('sendBtn'),
    progressSection: document.getElementById('progressSection'),
    progressFill: document.getElementById('progressFill'),
    totalEmails: document.getElementById('totalEmails'),
    successEmails: document.getElementById('successEmails'),
    failedEmails: document.getElementById('failedEmails'),
    emailLog: document.getElementById('emailLog'),
    resultsSection: document.getElementById('resultsSection'),
    resultsContent: document.getElementById('resultsContent')
};

// Appliquer la config chargée au DOM maintenant que `elements` est défini
(function applySavedConfigToDOM() {
    try {
        const saved = localStorage.getItem('hyperemail.config');
        if (!saved) return;
        const obj = JSON.parse(saved);
    // emailUser/emailPass removed from UI; only apply smtpHost if present
        if (obj.smtpHost && elements.smtpHost) {
            const sel = elements.smtpHost;
            const opts = Array.from(sel.options).map(o => o.value);
            if (!opts.includes(obj.smtpHost)) {
                sel.value = 'custom';
                if (elements.customSmtpGroup) elements.customSmtpGroup.style.display = 'block';
                if (elements.customSmtp) elements.customSmtp.value = obj.smtpHost;
            } else {
                sel.value = obj.smtpHost;
            }
        }
    } catch (err) {
        console.warn("Impossible d'appliquer la configuration locale au DOM", err && err.message);
    }
})();

// Logout button (if present)
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        try {
            await fetch('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': authToken ? 'Bearer ' + authToken : '' } });
        } catch (e) { /* ignore */ }
        document.cookie = 'hyperemail_token=; Max-Age=0; path=/';
        localStorage.removeItem('hyperemail.token');
        window.location.href = '/login';
    });
}

// --- Stored CSVs UI (split mairie / autres) ---
const storedCsvsMairieEl = document.getElementById('storedCsvsMairie');
const storedCsvsAutresEl = document.getElementById('storedCsvsAutres');
async function loadStoredCsvs() {
    if (!storedCsvsMairieEl || !storedCsvsAutresEl) return;
    storedCsvsMairieEl.innerHTML = '<em>Chargement...</em>';
    storedCsvsAutresEl.innerHTML = '<em>Chargement...</em>';
    try {
        const headers = { 'Content-Type': 'application/json' };
        if (authToken) headers['Authorization'] = 'Bearer ' + authToken;
        const resp = await fetch('/api/pending-lists', { headers, credentials: 'same-origin' });
        if (resp.status === 401) {
            storedCsvsMairieEl.innerHTML = '<em>Connectez-vous</em>';
            storedCsvsAutresEl.innerHTML = '<em>Connectez-vous</em>';
            return;
        }
        if (!resp.ok) { storedCsvsMairieEl.innerHTML = '<em>Erreur</em>'; storedCsvsAutresEl.innerHTML = '<em>Erreur</em>'; return; }
        const j = await resp.json();
        const lists = (j && j.lists) ? j.lists : [];
        const mairie = lists.filter(x => (x.mode || '').toLowerCase() === 'mairie');
        const autres = lists.filter(x => (x.mode || '').toLowerCase() === 'autres');

        const renderColumn = (el, items) => {
            if (!el) return;
            if (!items || items.length === 0) { el.innerHTML = '<em>Aucune liste</em>'; return; }
            el.innerHTML = '';
            for (const l of items) {
                const row = document.createElement('div');
                row.className = 'csv-row';
                row.style.display = 'flex'; row.style.justifyContent = 'space-between'; row.style.alignItems = 'center'; row.style.padding = '6px 0';
                const left = document.createElement('div'); left.textContent = `${l.name || 'Sans nom'} - ${new Date(l.created_at).toLocaleString()}`;
                const actions = document.createElement('div');
                const dl = document.createElement('button'); dl.textContent = 'Télécharger'; dl.className = 'btn btn-secondary'; dl.style.marginRight = '8px';
                dl.addEventListener('click', () => { window.location.href = `/api/pending-list/${l.id}/download`; });
                const del = document.createElement('button'); del.textContent = 'Supprimer'; del.className = 'btn'; del.style.background = 'var(--error-color)'; del.style.color = '#fff';
                del.addEventListener('click', async () => {
                    if (!confirm('Supprimer cette liste ?')) return;
                    const headers2 = { 'Content-Type': 'application/json' };
                    if (authToken) headers2['Authorization'] = 'Bearer ' + authToken;
                    const r = await fetch(`/api/pending-list/${l.id}`, { method: 'DELETE', headers: headers2, credentials: 'same-origin' });
                    const res = await r.json();
                    if (res.success) { showNotification('Liste supprimée', 'success'); loadStoredCsvs(); }
                    else showNotification('Erreur suppression', 'error');
// Exemple d'intégration pour l'envoi d'emails (à placer après l'envoi ou dans la gestion du résultat)
function handleSendResult(sendResult, totalScraped) {
    if (sendResult && sendResult.summary) {
        const sent = sendResult.summary.sent;
        const failed = sendResult.summary.failed;
        const successRate = sendResult.summary.successRate || 0;
        const estimatedTime = sendResult.summary.estimatedTime || 0;
        showNotification(`Scrap terminé : ${totalScraped} emails trouvés, ${sent} envoyés !`, 'success');
        if (failed > 0) showNotification(`${failed} échecs d'envoi.`, 'error');
    }
}
                });
                actions.appendChild(dl); actions.appendChild(del);
                row.appendChild(left); row.appendChild(actions);
                el.appendChild(row);
            }
        };

        renderColumn(storedCsvsMairieEl, mairie);
        renderColumn(storedCsvsAutresEl, autres);
    } catch (e) {
        storedCsvsMairieEl.innerHTML = '<em>Erreur: ' + (e.message || '') + '</em>';
        storedCsvsAutresEl.innerHTML = '<em>Erreur: ' + (e.message || '') + '</em>';
    }
}

// Load stored CSVs on start
loadStoredCsvs();

// Gestion du SMTP personnalisé
elements.smtpHost.addEventListener('change', (e) => {
    if (e.target.value === 'custom') {
        elements.customSmtpGroup.style.display = 'block';
    } else {
        elements.customSmtpGroup.style.display = 'none';
        config.smtpHost = e.target.value;
    }
});

elements.customSmtp.addEventListener('input', (e) => {
    config.smtpHost = e.target.value;
});

// Gestion du drag & drop
elements.uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    elements.uploadArea.classList.add('dragover');
});

elements.uploadArea.addEventListener('dragleave', () => {
    elements.uploadArea.classList.remove('dragover');
});

elements.uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
        handleFileUpload(file);
    } else {
        showNotification('Veuillez sélectionner un fichier CSV', 'error');
    }
});

elements.uploadArea.addEventListener('click', () => {
    elements.csvFile.click();
});

elements.csvFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleFileUpload(file);
    }
});

elements.removeFile.addEventListener('click', (e) => {
    e.stopPropagation();
    resetFileUpload();
});

// Gestion de l'upload de fichier
function handleFileUpload(file) {
    // Validation du fichier
    if (!file.name.endsWith('.csv')) {
        showNotification('Veuillez sélectionner un fichier CSV valide', 'error');
        return;
    }
    
    // Limite de taille de fichier (5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
        showNotification('Le fichier est trop volumineux (max 5MB)', 'error');
        return;
    }
    
    const reader = new FileReader();
    
    reader.onload = (e) => {
        try {
            const content = e.target.result;
            parseCSV(content);
            
            if (csvData.length === 0) {
                showNotification('Le fichier CSV est vide ou invalide', 'error');
                return;
            }
            
            if (csvData.length > 100) {
                showNotification('Le fichier contient trop d\'emails (max 100)', 'error');
                csvData = [];
                return;
            }
            
            // Afficher les infos du fichier
            elements.fileName.textContent = file.name;
            elements.fileSize.textContent = `(${formatFileSize(file.size)})`;
            elements.uploadArea.style.display = 'none';
            elements.fileInfo.style.display = 'flex';
            
            // Afficher l'aperçu
            displayPreview();
            
            // Activer le bouton d'envoi si la config est complète
            checkFormValidity();
            
            showNotification(`${csvData.length} email(s) chargé(s) avec succès`, 'success');

            // Upload pending list to server if authenticated
            try {
                if (authToken) {
                    const rows = csvData.map(r => ({ email: r.email, phone: r.phone || '', address: r.address || '', source: r.source || '', nom: r.nom || '' }));
                    fetch('/api/pending-list', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken }, body: JSON.stringify({ mode: 'upload', name: file.name, rows }) })
                        .then(resp => resp.json())
                        .then(j => { if (j.success) console.log('Liste uploadée, id=', j.listId); else console.warn('Upload pending list failed', j); })
                        .catch(err => console.warn('Upload error', err));
                }
            } catch (e) { console.warn('Erreur upload pending list', e && e.message); }
        } catch (error) {
            showNotification('Erreur lors de la lecture du fichier', 'error');
            console.error(error);
        }
    };
    
    reader.onerror = () => {
        showNotification('Erreur lors de la lecture du fichier', 'error');
    };
    
    reader.readAsText(file);
}

// Parser le CSV (gère CRLF et lignes vides)
function parseCSV(content) {
    const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
    if (lines.length === 0) {
        csvData = [];
        return;
    }

    const headers = lines[0].split(',').map(h => h.trim());

    csvData = [];
    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length === headers.length) {
            const row = {};
            headers.forEach((header, index) => {
                row[header] = (values[index] || '').trim();
            });
            csvData.push(row);
        }
    }
}

// Parser une ligne CSV (gère les guillemets)
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current);
    
    return result;
}

// Afficher l'aperçu
function displayPreview() {
    elements.emailPreview.innerHTML = '';
    
    csvData.forEach((row, index) => {
        const item = document.createElement('div');
        item.className = 'email-item';
        item.innerHTML = `
            <strong><i class="fas fa-envelope"></i> Email ${index + 1}</strong>
            <div><strong>À:</strong> ${row.email} (${row.nom})</div>
            <div><strong>Sujet:</strong> ${row.sujet}</div>
            <div><strong>Message:</strong> ${row.message}</div>
        `;
        elements.emailPreview.appendChild(item);
    });
    
    elements.previewSection.style.display = 'block';
}

// Réinitialiser l'upload
function resetFileUpload() {
    csvData = [];
    elements.csvFile.value = '';
    elements.uploadArea.style.display = 'block';
    elements.fileInfo.style.display = 'none';
    elements.previewSection.style.display = 'none';
    elements.sendBtn.disabled = true;
}

// Vérifier la validité du formulaire
function checkFormValidity() {
    // Without sender credentials in the UI, only require CSV and SMTP selection
    const csvValid = csvData.length > 0;
    elements.sendBtn.disabled = !csvValid;
}

// Écouter les changements de configuration

// Sauvegarder la configuration localement
function saveConfigLocal() {
    try {
        const toSave = {
            smtpHost: (elements.smtpHost.value === 'custom') ? elements.customSmtp.value.trim() : elements.smtpHost.value
        };
        localStorage.setItem('hyperemail.config', JSON.stringify(toSave));
    } catch (err) {
        console.warn('Erreur lors de la sauvegarde locale', err && err.message);
    }
}
elements.smtpHost.addEventListener('change', saveConfigLocal);
elements.customSmtp.addEventListener('change', saveConfigLocal);

// Envoyer les emails
elements.sendBtn.addEventListener('click', async () => {
    // Sender credentials no longer provided via UI. Only use selected SMTP host.
    if (elements.smtpHost.value === 'custom') {
        config.smtpHost = elements.customSmtp.value.trim();
    } else {
        config.smtpHost = elements.smtpHost.value;
    }
    
    // Afficher la section de progression
    elements.progressSection.style.display = 'block';
    elements.resultsSection.style.display = 'none';
    elements.sendBtn.disabled = true;
    elements.emailLog.innerHTML = '';
    
    // Initialiser les stats
    elements.totalEmails.textContent = csvData.length;
    elements.successEmails.textContent = '0';
    elements.failedEmails.textContent = '0';
    elements.progressFill.style.width = '0%';
    
    // Envoyer les emails
    await sendEmails();
});

// Template save button
const saveTemplateBtn = document.getElementById('saveTemplateBtn');
if (saveTemplateBtn) {
    saveTemplateBtn.addEventListener('click', async () => {
        const from = document.getElementById('templateFrom').value.trim();
        const sujet = document.getElementById('templateSujet').value.trim();
        const message = document.getElementById('templateMessage').value.trim();
        if (!from || !sujet || !message) { showNotification('from, sujet et message requis', 'error'); return; }
        try {
            const headers = { 'Content-Type': 'application/json' };
            if (authToken) headers['Authorization'] = 'Bearer ' + authToken;
            const resp = await fetch('/api/template', { method: 'POST', headers, body: JSON.stringify({ from, sujet, message }) });
            const j = await resp.json();
            if (j.success) showNotification('Template enregistré. Les listes importées seront envoyées automatiquement.', 'success');
            else showNotification('Erreur enregistrement template: ' + (j.error||''), 'error');
        } catch (err) {
            showNotification('Erreur: ' + err.message, 'error');
        }
    });
}

// --- Message editor enhancements ---
const templateMessageEl = document.getElementById('templateMessage');
const messagePreviewEl = document.getElementById('messagePreview');
const charCountEl = document.getElementById('charCount');
const editorToolbar = document.getElementById('editorToolbar');
const tokenInsert = document.getElementById('tokenInsert');

function updatePreviewAndCount() {
    if (!templateMessageEl) return;
    const val = templateMessageEl.value || '';
    if (messagePreviewEl) messagePreviewEl.textContent = val;
    if (charCountEl) charCountEl.textContent = val.length;
}

function autosizeTextarea(el) {
    if (!el) return;
    const MAX = 260; // px - should match CSS .message-editor textarea max-height
    el.style.height = 'auto';
    const desired = el.scrollHeight;
    if (desired > MAX) {
        el.style.height = MAX + 'px';
        el.style.overflowY = 'auto';
    } else {
        el.style.height = desired + 'px';
        el.style.overflowY = 'hidden';
    }
}

if (templateMessageEl) {
    // initial sizing and preview
    autosizeTextarea(templateMessageEl);
    updatePreviewAndCount();
    templateMessageEl.addEventListener('input', () => {
        autosizeTextarea(templateMessageEl);
        updatePreviewAndCount();
    });
}

// Toolbar button handling (bold/italic)
if (editorToolbar) {
    editorToolbar.addEventListener('click', (e) => {
        const btn = e.target.closest('.tool-btn');
        if (!btn) return;
        const action = btn.dataset.action;
        if (!templateMessageEl) return;
        const start = templateMessageEl.selectionStart;
        const end = templateMessageEl.selectionEnd;
        const before = templateMessageEl.value.slice(0, start);
        const sel = templateMessageEl.value.slice(start, end);
        const after = templateMessageEl.value.slice(end);

        if (action === 'bold') {
            templateMessageEl.value = before + '**' + sel + '**' + after;
            templateMessageEl.selectionStart = start + 2;
            templateMessageEl.selectionEnd = end + 2;
        } else if (action === 'italic') {
            templateMessageEl.value = before + '*' + sel + '*' + after;
            templateMessageEl.selectionStart = start + 1;
            templateMessageEl.selectionEnd = end + 1;
        }
        autosizeTextarea(templateMessageEl);
        updatePreviewAndCount();
        templateMessageEl.focus();
    });
}

// Token insertion
if (tokenInsert && templateMessageEl) {
    tokenInsert.addEventListener('change', (e) => {
        const token = e.target.value;
        if (!token) return;
        const pos = templateMessageEl.selectionStart || templateMessageEl.value.length;
        const before = templateMessageEl.value.slice(0, pos);
        const after = templateMessageEl.value.slice(pos);
        templateMessageEl.value = before + token + after;
        templateMessageEl.selectionStart = templateMessageEl.selectionEnd = pos + token.length;
        // reset select
        tokenInsert.value = '';
        autosizeTextarea(templateMessageEl);
        updatePreviewAndCount();
        templateMessageEl.focus();
    });
}

// Ensure the preview updates when loading templates
async function loadTemplatePreview() {
    try {
        const resp = await fetch('/api/template');
        if (!resp.ok) return;
        const j = await resp.json();
        if (j && j.template && j.template.message) {
            if (templateMessageEl && !templateMessageEl.value) {
                templateMessageEl.value = j.template.message;
                autosizeTextarea(templateMessageEl);
                updatePreviewAndCount();
            }
        }
    } catch (e) { /* ignore */ }
}

loadTemplatePreview();

// Fonction d'envoi des emails
async function sendEmails() {
    let success = 0;
    let failed = 0;
    const errors = [];
    
    for (let i = 0; i < csvData.length; i++) {
        const emailData = csvData[i];
        
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout
            
            const response = await fetch('/api/send-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    config: config,
                    emailData: emailData
                }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`Erreur HTTP: ${response.status}`);
            }
            
            const result = await response.json();
            
            if (result.success) {
                success++;
                addLogEntry(`Email envoyé à ${emailData.nom} (${emailData.email})`, 'success');
            } else {
                failed++;
                errors.push({ email: emailData.email, error: result.error });
                addLogEntry(`Échec pour ${emailData.email}: ${result.error}`, 'error');
            }
        } catch (error) {
            failed++;
            const errorMsg = error.name === 'AbortError' ? 'Timeout' : error.message;
            errors.push({ email: emailData.email, error: errorMsg });
            addLogEntry(`Erreur pour ${emailData.email}: ${errorMsg}`, 'error');
        }
        
        // Mettre à jour la progression
        const progress = ((i + 1) / csvData.length) * 100;
        elements.progressFill.style.width = `${progress}%`;
        elements.successEmails.textContent = success;
        elements.failedEmails.textContent = failed;
        
        // Petit délai entre les envois
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Afficher les résultats
    showResults(success, failed, errors);
}

// Ajouter une entrée au log
function addLogEntry(message, type) {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'times-circle'}"></i>
        <span>${message}</span>
    `;
    elements.emailLog.appendChild(entry);
    elements.emailLog.scrollTop = elements.emailLog.scrollHeight;
}

// Afficher les résultats finaux
function showResults(success, failed, errors) {
    elements.resultsSection.style.display = 'block';
    
    let html = `
        <div class="stat-summary">
            <div class="stat-item success">
                <i class="fas fa-check-circle"></i>
                <h3>${success}</h3>
                <p>Emails envoyés avec succès</p>
            </div>
            <div class="stat-item error">
                <i class="fas fa-times-circle"></i>
                <h3>${failed}</h3>
                <p>Échecs d'envoi</p>
            </div>
        </div>
    `;
    
    if (errors.length > 0) {
        html += `
            <div class="error-details">
                <h3><i class="fas fa-exclamation-triangle"></i> Détails des erreurs</h3>
                <ul>
                    ${errors.map(err => `<li><strong>${err.email}:</strong> ${err.error}</li>`).join('')}
                </ul>
            </div>
        `;
    }
    
    html += `
        <button class="btn btn-primary" onclick="location.reload()">
            <i class="fas fa-redo"></i>
            Envoyer d'autres emails
        </button>
    `;
    
    elements.resultsContent.innerHTML = html;
    elements.sendBtn.disabled = false;
}

// Utilitaires
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function showNotification(message, type) {
    // Créer une notification simple
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'error' ? 'var(--error-color)' : 'var(--success-color)'};
        color: white;
        border-radius: 10px;
        box-shadow: var(--shadow);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}
