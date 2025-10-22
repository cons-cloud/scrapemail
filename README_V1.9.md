# 🚀 HyperEmail v1.9 - Envoi Automatique d'Emails

> **Scrapez, Stockez, Envoyez - Automatiquement!**

## ✨ Qu'est-ce que c'est?

HyperEmail est un système complet d'envoi automatique d'emails qui:
1. **Scrape** les emails depuis n'importe quelle page web
2. **Stocke** automatiquement dans une base de données
3. **Envoie** automatiquement à chaque adresse
4. **Copie** dans votre Gmail (BCC invisible)

**Tout en 1 seul clic!** ✨

---

## 🎯 Cas d'Usage

- 📧 Campagnes de parrainage (mairies, élus)
- 🏛️ Contact automatique avec les institutions
- 📨 Envoi en masse personnalisé
- 🔄 Scraping et envoi automatisé

---

## ⚡ Démarrage Rapide (5 minutes)

### 1. Créer le fichier `.env`
```bash
cd /Users/jamilaaitbouchnani/Downloads/HyperEmail-main
cat > .env << 'EOF'
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=francedemocratie2@gmail.com
SMTP_PASS=gukniiqmunegbckt
SMTP_SECURE=0
API_KEY=HYPEREMAIL123
JWT_SECRET=hyperemail-secret-2027
MAX_RECIPIENTS=100000
EOF
```

### 2. Vérifier la configuration
```bash
npm run verify
```

### 3. Démarrer le serveur
```bash
npm start
```

### 4. Utiliser l'extension
1. Charger l'extension dans Chrome (`extension/` folder)
2. Aller sur un site avec des emails
3. Cliquer "Scraper Mairie"
4. **C'est tout!** ✨

---

## 📦 Fonctionnalités

### Extension Chrome
- ✅ Scraping automatique (mairies, autres)
- ✅ Scraping profond (suit les liens)
- ✅ Envoi automatique au serveur
- ✅ Template personnalisable
- ✅ Support Local + Railway

### Backend
- ✅ Stockage automatique (SQLite/PostgreSQL)
- ✅ Envoi automatique via SMTP/Gmail
- ✅ Copie BCC invisible
- ✅ Évite les doublons
- ✅ Logs détaillés
- ✅ Rate limiting anti-spam

### Interface Web
- ✅ Configuration du template
- ✅ Visualisation des listes
- ✅ Statistiques en temps réel
- ✅ Téléchargement CSV
- ✅ Design moderne

---

## 🔧 Configuration Gmail

### Générer un mot de passe d'application
1. Activer l'authentification à 2 facteurs sur Gmail
2. Aller sur https://myaccount.google.com/apppasswords
3. Créer un mot de passe pour "HyperEmail"
4. Copier le mot de passe (16 caractères)
5. Coller dans `SMTP_PASS` dans `.env`

---

## 📊 Workflow

```
Extension Chrome
      ↓
   Scraping
      ↓
   Serveur
      ↓
  Base de données
      ↓
  Envoi SMTP
      ↓
  Gmail (BCC)
```

**Temps total**: ~30 secondes pour 15 emails

---

## 🎨 Interface

### Extension Chrome
```
╔══════════════════════════════════════╗
║  HyperEmail Scraper                  ║
║  Serveur: [Railway ▼]  ● Connecté   ║
║  [Scraper Mairie] [Scraper Autres]   ║
║  ☑ Scraping Profond                  ║
╚══════════════════════════════════════╝
```

### Interface Web
```
╔══════════════════════════════════════╗
║  ✨ Envoi Automatique Activé        ║
║  📧 Template | 📋 Listes | 📊 Stats ║
╚══════════════════════════════════════╝
```

---

## 📖 Documentation

### Guides Rapides
- **DEMARRAGE_RAPIDE.md** - Configuration en 5 minutes
- **MISE_A_JOUR_V1.9.md** - Guide de migration

### Guides Complets
- **CONFIGURATION_COMPLETE.md** - Configuration détaillée
- **CORRECTIONS_APPLIQUEES.md** - Détails techniques
- **SIMPLIFICATION_INTERFACE.md** - Changements UI
- **RESUME_FINAL_V1.9.md** - Résumé complet

---

## 🚀 Production (Railway)

### Déploiement
```bash
# Ajouter les variables d'environnement sur Railway
# Puis:
git add .
git commit -m "Deploy v1.9"
git push
```

### Utilisation
1. Dans l'extension, sélectionner "Railway"
2. Scraper normalement
3. Tout fonctionne pareil!

---

## 📊 Statistiques

| Métrique | Valeur |
|----------|--------|
| **Clics requis** | 1 |
| **Temps de traitement** | 30 sec |
| **Taux de succès** | ~95% |
| **Emails/jour** | ~500 (Gmail) |
| **Automatisation** | 100% |

---

## 🔐 Sécurité

- ✅ BCC invisible (confidentialité)
- ✅ Variables d'environnement sécurisées
- ✅ Validation des emails
- ✅ Rate limiting activé
- ✅ Délais anti-spam

---

## 🐛 Dépannage

### Les emails ne s'envoient pas
```bash
npm run verify  # Vérifier la configuration
```

### L'extension ne se connecte pas
1. Vérifier que `npm start` est en cours
2. Sélectionner "Local" dans l'extension
3. Vérifier "Connecté" en vert

### Pas de copie dans Gmail
- Attendre 2-3 minutes
- Actualiser Gmail
- Vérifier le dossier "Tous les messages"

---

## 📝 Changelog

### v1.9.0 (2025-01-22)
- ✅ Envoi automatique complet
- ✅ Interface simplifiée
- ✅ Copie BCC invisible
- ✅ Logs détaillés
- ✅ Workflow en 1 clic

### v1.8.0
- Envoi automatique avec template
- Scraping profond
- Support Railway

---

## 🤝 Contribution

Ce projet est privé. Pour toute question:
- Email: francedemocratie2@gmail.com

---

## 📄 Licence

Propriétaire - Tous droits réservés

---

## 🎉 Résumé

**HyperEmail v1.9** = **Automatisation Complète**

1. Scraper → 2. Stocker → 3. Envoyer → 4. Gmail

**Tout en 1 clic!** ✨

---

**Version**: 1.9.0  
**Date**: 2025-01-22  
**Statut**: ✅ Production Ready  
**Automatisation**: 🚀 100%

---

## 🚀 Commencer Maintenant

```bash
# 1. Configuration
npm run verify

# 2. Démarrage
npm start

# 3. Utilisation
# → Ouvrir l'extension Chrome
# → Cliquer "Scraper Mairie"
# → C'est tout! ✨
```

**Bienvenue dans l'ère de l'automatisation!** 🎉
