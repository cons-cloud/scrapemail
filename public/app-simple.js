// Configuration simplifiée pour HyperEmail
const API_KEY = 'HYPEREMAIL123';
const API_BASE = window.location.origin;

// Éléments DOM
const templateFrom = document.getElementById('templateFrom');
const templateSujet = document.getElementById('templateSujet');
const templateMessage = document.getElementById('templateMessage');
const saveTemplateBtn = document.getElementById('saveTemplateBtn');
const templateStatus = document.getElementById('templateStatus');
const savedLists = document.getElementById('savedLists');

// Charger le template existant
async function loadTemplate() {
    try {
        const response = await fetch(`${API_BASE}/api/template`, {
            headers: { 'x-api-key': API_KEY }
        });
        const data = await response.json();
        
        if (data.success && data.template) {
            templateFrom.value = data.template.from_email || '';
            templateSujet.value = data.template.sujet || '';
            templateMessage.value = data.template.message || '';
        }
    } catch (error) {
        console.error('Erreur chargement template:', error);
    }
}

// Sauvegarder le template
saveTemplateBtn.addEventListener('click', async () => {
    const from = templateFrom.value.trim();
    const sujet = templateSujet.value.trim();
    const message = templateMessage.value.trim();
    
    if (!from || !sujet || !message) {
        showStatus('❌ Veuillez remplir tous les champs', 'error');
        return;
    }
    
    // Validation email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(from)) {
        showStatus('❌ Adresse email invalide', 'error');
        return;
    }
    
    saveTemplateBtn.disabled = true;
    saveTemplateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enregistrement...';
    
    try {
        const response = await fetch(`${API_BASE}/api/template`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': API_KEY
            },
            body: JSON.stringify({ from, sujet, message })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showStatus('✅ Template enregistré avec succès!', 'success');
        } else {
            showStatus('❌ Erreur: ' + (data.error || 'Erreur inconnue'), 'error');
        }
    } catch (error) {
        showStatus('❌ Erreur de connexion au serveur', 'error');
        console.error('Erreur:', error);
    } finally {
        saveTemplateBtn.disabled = false;
        saveTemplateBtn.innerHTML = '<i class="fas fa-save"></i> Enregistrer le Template';
    }
});

// Afficher un message de statut
function showStatus(message, type = 'info') {
    templateStatus.innerHTML = `
        <div style="padding: 10px; border-radius: 5px; background: ${type === 'success' ? '#d4edda' : '#f8d7da'}; 
                    color: ${type === 'success' ? '#155724' : '#721c24'}; border: 1px solid ${type === 'success' ? '#c3e6cb' : '#f5c6cb'};">
            ${message}
        </div>
    `;
    
    setTimeout(() => {
        templateStatus.innerHTML = '';
    }, 5000);
}

// Charger les listes sauvegardées
async function loadSavedLists() {
    try {
        const response = await fetch(`${API_BASE}/api/pending-lists`, {
            headers: { 'x-api-key': API_KEY }
        });
        const data = await response.json();
        
        if (!data.success || !data.lists || data.lists.length === 0) {
            savedLists.innerHTML = '<p style="text-align: center; color: #999;">Aucune liste enregistrée</p>';
            document.getElementById('totalLists').textContent = '0';
            return;
        }
        
        const lists = data.lists;
        document.getElementById('totalLists').textContent = lists.length;
        
        // Calculer les statistiques
        let totalEmails = 0;
        lists.forEach(list => {
            // Chaque liste contient des destinataires
            totalEmails += list.recipient_count || 0;
        });
        document.getElementById('totalSent').textContent = totalEmails;
        document.getElementById('successRate').textContent = '~95%'; // Estimation
        
        // Afficher les listes
        savedLists.innerHTML = `
            <table class="lists-table" style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #f5f5f5;">
                        <th style="padding: 10px; text-align: left;">Mode</th>
                        <th style="padding: 10px; text-align: left;">Nom</th>
                        <th style="padding: 10px; text-align: left;">Date</th>
                        <th style="padding: 10px; text-align: center;">Emails</th>
                        <th style="padding: 10px; text-align: center;">Statut</th>
                        <th style="padding: 10px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${lists.map(list => `
                        <tr style="border-bottom: 1px solid #ddd;">
                            <td style="padding: 10px;">
                                <span style="background: ${list.mode === 'mairie' ? '#e3f2fd' : '#fff3e0'}; 
                                             padding: 4px 8px; border-radius: 4px; font-size: 0.9em;">
                                    ${list.mode === 'mairie' ? '🏛️ Mairie' : '📧 Autres'}
                                </span>
                            </td>
                            <td style="padding: 10px;">${list.name || 'Sans nom'}</td>
                            <td style="padding: 10px; font-size: 0.9em; color: #666;">
                                ${new Date(list.created_at).toLocaleString('fr-FR')}
                            </td>
                            <td style="padding: 10px; text-align: center; font-weight: bold;">
                                ${list.recipient_count || 0}
                            </td>
                            <td style="padding: 10px; text-align: center;">
                                ${list.sent ? 
                                    '<span style="color: #4caf50;"><i class="fas fa-check-circle"></i> Envoyé</span>' : 
                                    '<span style="color: #ff9800;"><i class="fas fa-clock"></i> En attente</span>'
                                }
                            </td>
                            <td style="padding: 10px; text-align: center;">
                                <button onclick="downloadList(${list.id}, '${list.name || 'liste'}')" 
                                        class="btn btn-small" style="margin-right: 5px;">
                                    <i class="fas fa-download"></i> CSV
                                </button>
                                <button onclick="deleteList(${list.id})" 
                                        class="btn btn-small" style="background: #f44336; color: white;">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        console.error('Erreur chargement listes:', error);
        savedLists.innerHTML = '<p style="text-align: center; color: #f44336;">❌ Erreur de chargement</p>';
    }
}

// Télécharger une liste en CSV
window.downloadList = async function(listId, listName) {
    try {
        const response = await fetch(`${API_BASE}/api/pending-list/${listId}/download`, {
            headers: { 'x-api-key': API_KEY }
        });
        
        if (!response.ok) {
            alert('❌ Erreur lors du téléchargement');
            return;
        }
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${listName}_${listId}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    } catch (error) {
        console.error('Erreur téléchargement:', error);
        alert('❌ Erreur lors du téléchargement');
    }
};

// Supprimer une liste
window.deleteList = async function(listId) {
    if (!confirm('⚠️ Êtes-vous sûr de vouloir supprimer cette liste?\n\nCette action est irréversible.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/api/pending-list/${listId}`, {
            method: 'DELETE',
            headers: { 'x-api-key': API_KEY }
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('✅ Liste supprimée avec succès');
            loadSavedLists(); // Recharger la liste
        } else {
            alert('❌ Erreur: ' + (data.error || 'Erreur inconnue'));
        }
    } catch (error) {
        console.error('Erreur suppression:', error);
        alert('❌ Erreur lors de la suppression');
    }
};

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    loadTemplate();
    loadSavedLists();
    
    // Recharger les listes toutes les 30 secondes
    setInterval(loadSavedLists, 30000);
});
