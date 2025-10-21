# ✅ Correction du Problème d'Envoi d'Emails

## Problèmes Identifiés et Corrigés

### 1. **Conflit de Ports** ✅ CORRIGÉ
- **Problème**: L'extension utilisait `http://localhost:3000` alors que le serveur écoute sur le port `3001`
- **Solution**: Correction de l'URL dans `popup.js` ligne 47

### 2. **Variable authToken Non Définie** ✅ CORRIGÉ
- **Problème**: La variable `authToken` était utilisée mais jamais déclarée dans `popup.js`
- **Solution**: Ajout de la déclaration et chargement depuis le stockage local (lignes 35-43)

### 3. **Gestion de l'URL du Serveur** ✅ CORRIGÉ
- **Problème**: Le `contentScript.js` utilisait une URL hardcodée
- **Solution**: Récupération dynamique de la préférence serveur depuis le stockage Chrome (lignes 123-126)

### 4. **Listener de Messages Manquant** ✅ CORRIGÉ
- **Problème**: Le popup ne recevait pas les mises à jour de statut du contentScript
- **Solution**: Ajout d'un listener `chrome.runtime.onMessage` dans `popup.js` (lignes 436-442)

## Configuration Requise

### Étape 1: Créer le fichier .env

Créez un fichier `.env` à la racine du projet:

```bash
# Configuration SMTP (Gmail recommandé)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votre.email@gmail.com
SMTP_PASS=votre_mot_de_passe_application
SMTP_SECURE=0

# Port du serveur
PORT=3001

# Clé API pour l'extension
API_KEY=HYPEREMAIL123

# Secret JWT
JWT_SECRET=change-me-to-something-secure

# Limite de destinataires
MAX_RECIPIENTS=100000

# Email API utilisateur
API_USER_EMAIL=api@local
API_USER_PASS=api-local-pass
```

### Étape 2: Configurer Gmail

1. Allez sur https://myaccount.google.com/apppasswords
2. Créez un mot de passe d'application
3. Copiez-le dans `SMTP_PASS` du fichier `.env`

### Étape 3: Démarrer le Serveur

```bash
npm install
npm start
```

Le serveur devrait afficher:
```
╔════════════════════════════════════════════╗
║     HYPEREMAIL - Serveur démarré           ║
╚════════════════════════════════════════════╝

🚀 Serveur en cours d'exécution sur http://localhost:3001
```

### Étape 4: Recharger l'Extension

1. Ouvrez Chrome et allez dans `chrome://extensions/`
2. Activez le "Mode développeur"
3. Cliquez sur le bouton "Recharger" de l'extension HyperEmail

### Étape 5: Tester

1. Ouvrez l'extension
2. Vérifiez que "Connecté" s'affiche en vert
3. Allez sur une page avec des emails (ex: annuaire de mairies)
4. Cliquez sur "Scraper Mairies"
5. Les emails devraient être:
   - Scrapés de la page
   - Envoyés automatiquement au serveur
   - Stockés dans la base de données
   - Envoyés par email (si un template est configuré)

## Flux de Fonctionnement

```
┌─────────────────┐
│  Page Web       │
│  (avec emails)  │
└────────┬────────┘
         │
         │ 1. Scraping
         ▼
┌─────────────────┐
│ contentScript.js│
│ (Extension)     │
└────────┬────────┘
         │
         │ 2. POST /api/pending-list
         ▼
┌─────────────────┐
│  server.js      │
│  (Port 3001)    │
└────────┬────────┘
         │
         │ 3. Stockage + Auto-send
         ▼
┌─────────────────┐
│  Base de        │
│  données        │
└─────────────────┘
         │
         │ 4. Envoi emails
         ▼
┌─────────────────┐
│  SMTP Gmail     │
│  (Destinataires)│
└─────────────────┘
```

## Vérification des Logs

### Logs du Serveur
```bash
📧 Début d'envoi de X emails...
📦 Traitement en Y lots de 50 emails
📤 Envoi du lot 1/Y (50 emails)
✅ Email envoyé à exemple@mail.com
⏳ Pause entre lots: 7s
📊 RAPPORT FINAL: X emails traités, Y envoyés, Z échecs
```

### Logs de l'Extension
Ouvrez la console de l'extension (F12 sur la popup):
```
⏳ Envoi de X emails au serveur...
✅ X emails envoyés avec succès au serveur
```

## Dépannage

### ❌ "Erreur de connexion"
- Vérifiez que le serveur est démarré
- Vérifiez que le port 3001 n'est pas bloqué par un firewall

### ❌ "Configuration SMTP manquante"
- Vérifiez que le fichier `.env` existe
- Vérifiez que `SMTP_USER` et `SMTP_PASS` sont renseignés

### ❌ "Aucun email valide à envoyer"
- Les emails ont peut-être déjà été envoyés (vérification anti-doublon)
- Vérifiez la table `send_logs` dans la base de données

### ❌ Emails non envoyés
- Vérifiez les logs du serveur pour voir les erreurs SMTP
- Vérifiez que le mot de passe d'application Gmail est correct
- Vérifiez que l'authentification à deux facteurs est activée sur Gmail

## Fichiers Modifiés

1. **extension/popup.js**
   - Ligne 47: URL du serveur corrigée (`localhost:3001`)
   - Lignes 35-43: Déclaration et chargement de `authToken`
   - Lignes 436-442: Listener de messages ajouté

2. **extension/contentScript.js**
   - Lignes 123-126: Récupération dynamique de l'URL du serveur
   - Ligne 158: Fermeture correcte du callback

3. **ENV_SETUP.md** (nouveau)
   - Documentation complète de configuration

4. **env.example** (nouveau)
   - Fichier d'exemple pour `.env`

## Support

Si vous rencontrez toujours des problèmes:
1. Vérifiez les logs du serveur
2. Vérifiez la console de l'extension (F12)
3. Vérifiez que toutes les dépendances sont installées
4. Redémarrez le serveur et rechargez l'extension
