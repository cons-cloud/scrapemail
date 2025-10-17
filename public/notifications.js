// Socket.IO Client setup
const socket = io();
const notificationsContainer = document.getElementById('notifications');

function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notificationsContainer.appendChild(notification);

    // Supprimer la notification après 5 secondes
    setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 5000);
}

// Écouter les événements de Socket.IO
socket.on('emailSent', (data) => {
    showNotification(data.message, 'success');
    console.log('Email envoyé:', data);
});

socket.on('emailError', (data) => {
    showNotification(data.message, 'error');
    console.log('Erreur d\'envoi:', data);
});