# 🔧 Configuration Complète - HyperEmail

## ✅ Corrections Appliquées

### 1. **Envoi Automatique Corrigé**
- ✅ Les emails scrapés sont maintenant **automatiquement envoyés** dès qu'ils sont stockés
- ✅ Fonctionne **même sans template** configuré (utilise un message par défaut)
- ✅ Logs détaillés pour suivre l'envoi en temps réel

### 2. **Copie Gmail Améliorée**
- ✅ Utilisation de **BCC** au lieu de CC pour copie invisible
- ✅ Les emails envoyés apparaîtront dans votre dossier "Envoyés" Gmail
- ✅ Les destinataires ne verront pas votre email en copie

### 3. **Stockage Automatique**
- ✅ Tous les emails scrapés sont stockés dans la base de données
- ✅ Évite les doublons (ne renvoie jamais à la même adresse)

---

## 🚀 Configuration Requise

### Étape 1: Créer le fichier `.env`

Créez un fichier `.env` à la racine du projet avec ce contenu:

```bash
# Configuration SMTP Gmail
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=francedemocratie2@gmail.com
SMTP_PASS=votre_mot_de_passe_application_gmail
SMTP_SECURE=0

# Port du serveur
PORT=3001

# Clé API pour l'extension
API_KEY=HYPEREMAIL123

# Secret JWT
JWT_SECRET=change-me-to-something-secure

# Limite de destinataires
MAX_RECIPIENTS=100000

# Utilisateur API (pour le stockage)
API_USER_EMAIL=api@local
API_USER_PASS=api-local-pass
```

### Étape 2: Configurer Gmail

#### A. Activer l'authentification à 2 facteurs
1. Allez sur https://myaccount.google.com/security
2. Activez la "Validation en deux étapes"

#### B. Générer un mot de passe d'application
1. Allez sur https://myaccount.google.com/apppasswords
2. Sélectionnez "Autre (nom personnalisé)"
3. Entrez "HyperEmail"
4. Cliquez sur "Générer"
5. **Copiez le mot de passe de 16 caractères** (sans espaces)
6. Collez-le dans `SMTP_PASS` dans votre fichier `.env`

---

## 📋 Vérification de la Configuration

### 1. Vérifier le fichier `.env`
```bash
cat .env
```

Assurez-vous que:
- ✅ `SMTP_USER` contient votre email Gmail complet
- ✅ `SMTP_PASS` contient le mot de passe d'application (16 caractères)
- ✅ Pas d'espaces avant ou après les valeurs

### 2. Démarrer le serveur
```bash
npm start
```

Vous devriez voir:
```
╔════════════════════════════════════════════╗
║     HYPEREMAIL - Serveur démarré           ║
╚════════════════════════════════════════════╝

🚀 Serveur en cours d'exécution sur http://localhost:3001
```

### 3. Tester l'extension

1. **Ouvrir l'extension Chrome**
2. **Vérifier la connexion** (doit afficher "Connecté" en vert)
3. **Aller sur une page** (ex: site de mairie)
4. **Cliquer sur "Scraper Mairies"**
5. **Observer les logs dans le terminal du serveur**:
   ```
   🚀 Démarrage envoi automatique pour la liste 1 (15 destinataires)
   ✅ Email envoyé (SMTP) à contact@mairie-exemple.fr - ID: <...>
   ✅ Email envoyé (SMTP) à maire@ville-exemple.fr - ID: <...>
   ...
   ✅ Auto-send: liste 1 envoyée (15/15 succès)
   ```

---

## 🔍 Diagnostic des Problèmes

### Problème: "SMTP non configuré"
**Cause**: Variables `SMTP_USER` ou `SMTP_PASS` manquantes dans `.env`

**Solution**:
1. Vérifiez que le fichier `.env` existe à la racine
2. Vérifiez que `SMTP_USER` et `SMTP_PASS` sont définis
3. Redémarrez le serveur

### Problème: "Erreur d'authentification SMTP"
**Cause**: Mot de passe d'application incorrect

**Solution**:
1. Régénérez un nouveau mot de passe d'application Gmail
2. Mettez à jour `SMTP_PASS` dans `.env`
3. Redémarrez le serveur

### Problème: "Les emails ne sont pas dans Gmail Envoyés"
**Cause**: Gmail peut mettre quelques minutes à synchroniser

**Solution**:
1. Attendez 2-3 minutes
2. Actualisez Gmail
3. Vérifiez le dossier "Tous les messages"
4. Les emails avec BCC peuvent apparaître différemment

### Problème: "Extension ne se connecte pas au serveur"
**Cause**: Serveur non démarré ou mauvaise URL

**Solution**:
1. Vérifiez que le serveur tourne sur http://localhost:3001
2. Dans l'extension, sélectionnez "Local" dans le menu déroulant
3. Vérifiez que le statut affiche "Connecté" en vert

---

## 📊 Flux de Fonctionnement

```
1. Extension scrape la page
   ↓
2. Envoie les emails au serveur (/api/pending-list)
   ↓
3. Serveur stocke les emails dans la base de données
   ↓
4. Serveur vérifie si SMTP est configuré
   ↓
5. Si OUI: Envoi automatique via /api/bulk-send
   - Envoie à chaque destinataire
   - Ajoute BCC à l'expéditeur (copie Gmail)
   - Enregistre dans send_logs (évite doublons)
   ↓
6. Logs détaillés dans le terminal
```

---

## 🎯 Commandes Utiles

### Démarrer le serveur
```bash
npm start
```

### Voir les logs en temps réel
Les logs s'affichent automatiquement dans le terminal

### Vérifier la base de données
```bash
# Si SQLite
sqlite3 data/hyperemail.db "SELECT * FROM send_logs ORDER BY created_at DESC LIMIT 10;"

# Voir les listes en attente
sqlite3 data/hyperemail.db "SELECT * FROM pending_lists ORDER BY created_at DESC;"
```

### Réinitialiser la base de données
```bash
rm data/hyperemail.db
npm start  # Recréera automatiquement la base
```

---

## 📧 Template Email (Optionnel)

Pour personnaliser le message envoyé, créez un template via l'interface web:

1. Ouvrez http://localhost:3001
2. Allez dans "Paramètres" ou "Template"
3. Configurez:
   - **Sujet**: Votre sujet personnalisé
   - **Message**: Votre message (utilisez `{{nom}}` pour personnaliser)

Exemple:
```
Sujet: Candidature Présidentielle 2027

Message:
Bonjour {{nom}},

Je me permets de vous contacter dans le cadre de ma candidature 
à l'élection présidentielle de 2027.

Cordialement,
Imam Coban
```

---

## ✨ Fonctionnalités Actives

- ✅ **Scraping automatique** des emails, téléphones, adresses
- ✅ **Scraping profond** (suit les liens de la page)
- ✅ **Stockage automatique** dans la base de données
- ✅ **Envoi automatique** dès le scraping terminé
- ✅ **Évite les doublons** (ne renvoie jamais 2 fois au même email)
- ✅ **Copie BCC** dans Gmail Envoyés
- ✅ **Logs détaillés** pour suivre chaque envoi
- ✅ **Gestion des erreurs** avec retry automatique
- ✅ **Rate limiting** pour éviter le spam
- ✅ **Délais aléatoires** entre emails (1-2 secondes)
- ✅ **Pause entre lots** (5-10 secondes tous les 50 emails)

---

## 🆘 Support

Si vous rencontrez des problèmes:

1. **Vérifiez les logs du serveur** (terminal où tourne `npm start`)
2. **Vérifiez les logs de l'extension** (Console Chrome: F12 > Console)
3. **Vérifiez le fichier `.env`**
4. **Testez la connexion SMTP** via l'interface web

---

## 🔐 Sécurité

- ✅ Le fichier `.env` est dans `.gitignore` (ne sera jamais committé)
- ✅ Utilisez toujours un mot de passe d'application Gmail (jamais votre mot de passe principal)
- ✅ Les emails sont envoyés avec BCC (copie invisible)
- ✅ Rate limiting activé pour éviter les abus
- ✅ Validation des emails avant envoi

---

## 📝 Notes Importantes

1. **Gmail limite les envois**: ~500 emails/jour pour un compte gratuit
2. **Délais entre emails**: Le système ajoute automatiquement des délais pour éviter le spam
3. **Doublons**: Le système ne renvoie jamais à une adresse déjà contactée
4. **Logs**: Tous les envois sont enregistrés dans `send_logs`
5. **BCC**: Les copies Gmail peuvent prendre 1-2 minutes pour apparaître

---

**Date de mise à jour**: 2025-01-XX
**Version**: 1.8
