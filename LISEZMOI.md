# 📧 HyperEmail - Guide Complet

## 🎉 Problème Résolu !

Votre extension et votre application n'envoyaient pas les emails. **Ce problème est maintenant CORRIGÉ** ✅

### Ce qui a été corrigé:
1. ✅ Port du serveur (3000 → 3001)
2. ✅ Variable `authToken` manquante
3. ✅ URL du serveur dynamique
4. ✅ Communication extension ↔ popup

## 🚀 Démarrage Rapide (5 minutes)

### 1️⃣ Vérifier la Configuration

```bash
npm run check
```

Ce script vérifie automatiquement que tout est bien configuré.

### 2️⃣ Configurer Gmail

1. Allez sur: https://myaccount.google.com/apppasswords
2. Créez un mot de passe d'application
3. Copiez le mot de passe de 16 caractères

### 3️⃣ Créer le Fichier .env

```bash
cp env.example .env
```

Éditez `.env` et modifiez:
```
SMTP_USER=votre.email@gmail.com
SMTP_PASS=le_mot_de_passe_de_16_caracteres
```

### 4️⃣ Démarrer

```bash
npm install
npm start
```

### 5️⃣ Recharger l'Extension

1. Ouvrez `chrome://extensions/`
2. Trouvez "HyperEmail Scraper"
3. Cliquez sur 🔄 "Recharger"

### 6️⃣ Tester

1. Ouvrez l'extension
2. Vérifiez "Connecté" en vert ✅
3. Scrapez une page
4. Les emails sont envoyés automatiquement ! 🎉

## 📚 Documentation

### Pour Démarrer
- **GUIDE_RAPIDE.md** - Guide de démarrage en 5 minutes
- **ENV_SETUP.md** - Configuration détaillée

### Pour Comprendre
- **CORRECTION_ENVOI_EMAILS.md** - Explication complète des corrections
- **RESUME_CORRECTIONS.md** - Résumé technique des changements

### Pour Dépanner
- **check-config.js** - Script de vérification (`npm run check`)
- **setup.sh** - Script de configuration automatique

## 🔧 Commandes Disponibles

```bash
# Vérifier la configuration
npm run check

# Démarrer le serveur
npm start

# Configuration automatique
./setup.sh

# Autres commandes
npm run worker    # Worker pour envoi en arrière-plan
npm run cli       # Interface en ligne de commande
npm test          # Tests
```

## ✅ Comment Savoir si Ça Marche ?

### Dans l'Extension
```
⏳ Envoi de 50 emails au serveur...
✅ 50 emails envoyés avec succès au serveur
```

### Dans le Terminal
```
📧 Début d'envoi de 50 emails...
📦 Traitement en 1 lots de 50 emails
✅ Email envoyé à exemple@mail.com
📊 RAPPORT FINAL: 50 emails traités, 50 envoyés, 0 échecs
```

## 🆘 Problèmes Courants

| Problème | Solution |
|----------|----------|
| "Erreur de connexion" | `npm start` |
| "Configuration SMTP manquante" | Créer le fichier `.env` |
| "Token invalide" | Vérifier `SMTP_PASS` dans `.env` |
| Extension "Non connecté" | Vérifier que le serveur est sur le port 3001 |

## 📊 Architecture

```
┌─────────────────┐
│  Extension      │ Scrape les emails de la page
│  Chrome         │
└────────┬────────┘
         │ POST /api/pending-list
         ▼
┌─────────────────┐
│  Serveur        │ Port 3001
│  Node.js        │
└────────┬────────┘
         │
         ├─► 💾 Base de données SQLite
         │
         └─► 📧 SMTP Gmail (envoi emails)
```

## 🎯 Fonctionnalités

- ✅ Scraping automatique d'emails depuis n'importe quelle page
- ✅ Détection intelligente des mairies (nom, maire, téléphone, adresse)
- ✅ Envoi automatique des emails via Gmail
- ✅ Interface web pour gérer les listes
- ✅ Système de templates pour personnaliser les messages
- ✅ Protection anti-spam (délais entre envois)
- ✅ Logs détaillés de tous les envois
- ✅ Support local et Railway (déploiement cloud)

## 🔒 Sécurité

- Mots de passe stockés de manière sécurisée
- Rate limiting pour éviter les abus
- Headers de sécurité (Helmet)
- Validation des emails
- Protection contre les doublons

## 📝 Variables d'Environnement

```bash
# SMTP (Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votre.email@gmail.com
SMTP_PASS=mot_de_passe_application

# Serveur
PORT=3001
API_KEY=HYPEREMAIL123
JWT_SECRET=votre-secret-jwt

# Limites
MAX_RECIPIENTS=100000
```

## 🌐 Déploiement

### Local
```bash
npm start
```

### Railway (Production)
```bash
npm run railway
```

Variables d'environnement à configurer sur Railway:
- `SMTP_USER`
- `SMTP_PASS`
- `DATABASE_URL` (PostgreSQL)
- `JWT_SECRET`

## 🧪 Tests

```bash
npm test
```

## 📦 Structure du Projet

```
HyperEmail-main/
├── extension/           # Extension Chrome
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js        # ✏️ Modifié
│   └── contentScript.js # ✏️ Modifié
├── server.js           # Serveur Express
├── db.js              # Gestion base de données
├── index.js           # CLI
├── package.json       # ✏️ Modifié (ajout npm run check)
├── .env               # Configuration (à créer)
├── env.example        # 📄 Nouveau
├── check-config.js    # 📄 Nouveau
├── setup.sh           # 📄 Nouveau
├── GUIDE_RAPIDE.md    # 📄 Nouveau
├── ENV_SETUP.md       # 📄 Nouveau
├── CORRECTION_ENVOI_EMAILS.md # 📄 Nouveau
└── RESUME_CORRECTIONS.md # 📄 Nouveau
```

## 👥 Support

Pour toute question:
1. Consultez `GUIDE_RAPIDE.md`
2. Exécutez `npm run check`
3. Vérifiez les logs du serveur
4. Vérifiez la console de l'extension (F12)

## 📄 Licence

ISC

---

**Version:** 1.6.0  
**Date de correction:** $(date)  
**Statut:** ✅ Fonctionnel
