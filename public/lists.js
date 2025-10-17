function showLists(lists) {
    const container = document.getElementById('savedLists');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!lists || lists.length === 0) {
        container.innerHTML = '<p>Aucune liste sauvegardée</p>';
        return;
    }

    const table = document.createElement('table');
    table.className = 'lists-table';
    
    // En-têtes
    const thead = document.createElement('thead');
    thead.innerHTML = `
        <tr>
            <th>Date</th>
            <th>Mode</th>
            <th>Nb. emails</th>
            <th>Actions</th>
        </tr>
    `;
    table.appendChild(thead);

    // Corps du tableau
    const tbody = document.createElement('tbody');
    lists.forEach(list => {
        const tr = document.createElement('tr');
        const date = new Date(list.created_at).toLocaleString();
        
        tr.innerHTML = `
            <td>${date}</td>
            <td>${list.mode || 'N/A'}</td>
            <td id="count-${list.id}">Chargement...</td>
            <td>
                <button onclick="downloadList(${list.id})" class="btn btn-small">
                    <i class="fas fa-download"></i> Télécharger
                </button>
            </td>
        `;
        
        tbody.appendChild(tr);
        
        // Charger le nombre d'emails
        fetch(`/api/pending-list/${list.id}/count`)
            .then(r => r.json())
            .then(data => {
                document.getElementById(`count-${list.id}`).textContent = data.count;
            })
            .catch(console.error);
    });
    
    table.appendChild(tbody);
    container.appendChild(table);
}

function downloadList(listId) {
    window.location.href = `/api/pending-list/${listId}/download`;
}

// Charger les listes au chargement de la page
document.addEventListener('DOMContentLoaded', () => {
    fetch('/api/pending-lists', {
        headers: {
            'x-api-key': 'HYPEREMAIL123'
        }
    })
    .then(r => r.json())
    .then(data => {
        if (data.success && data.lists) {
            showLists(data.lists);
        }
    })
    .catch(console.error);
});