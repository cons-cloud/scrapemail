# 📧 Configuration Gmail - Guide Complet

## ⚠️ Gmail N'est PAS Encore Configuré

Vous devez le configurer **maintenant** pour que l'application fonctionne.

## 🚀 Configuration en 3 Étapes (5 Minutes)

### Étape 1: Créer un Mot de Passe d'Application Gmail (2 min)

#### 1.1 Allez sur le site Gmail
```
https://myaccount.google.com/apppasswords
```

#### 1.2 Connectez-vous
- Utilisez votre compte Gmail
- Entrez votre mot de passe

#### 1.3 Créez un mot de passe d'application
1. Cliquez sur **"Sélectionner une application"**
2. Choisissez **"Autre (nom personnalisé)"**
3. Tapez: **"HyperEmail"**
4. Cliquez sur **"Générer"**

#### 1.4 Copiez le mot de passe
```
Vous verrez un mot de passe de 16 caractères comme:
abcd efgh ijkl mnop

⚠️ COPIEZ-LE MAINTENANT ! Vous ne pourrez plus le voir après.
```

### Étape 2: Créer le Fichier .env (1 min)

#### 2.1 Ouvrez le terminal dans le dossier du projet
```bash
cd /Users/jamilaaitbouchnani/Downloads/HyperEmail-main
```

#### 2.2 Copiez le fichier exemple
```bash
cp env.example .env
```

#### 2.3 Ouvrez le fichier .env
```bash
# Avec nano (simple)
nano .env

# Ou avec votre éditeur préféré
code .env
# ou
open .env
```

### Étape 3: Configurer les Identifiants (2 min)

#### 3.1 Modifiez ces 2 lignes dans .env

**AVANT:**
```bash
SMTP_USER=votre.email@gmail.com
SMTP_PASS=votre_mot_de_passe_application
```

**APRÈS:**
```bash
SMTP_USER=votreemail@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
```

**Exemple concret:**
```bash
SMTP_USER=francedemocratie2@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
```

#### 3.2 Sauvegardez le fichier
- **Nano:** Appuyez sur `Ctrl+X`, puis `Y`, puis `Entrée`
- **Autre éditeur:** Sauvegardez normalement

## ✅ Vérification

### Vérifiez que le fichier .env existe
```bash
ls -la .env
```

Vous devriez voir:
```
-rw-r--r--  1 user  staff  XXX Oct 21 16:45 .env
```

### Vérifiez le contenu
```bash
cat .env
```

Vous devriez voir vos identifiants (sans les guillemets):
```bash
SMTP_USER=votreemail@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
```

### Testez la configuration
```bash
npm run check
```

Vous devriez voir:
```
✅ SMTP_USER = votr...com
✅ SMTP_PASS = abcd...mnop
```

## 🎯 Fichier .env Complet

Voici à quoi doit ressembler votre fichier `.env`:

```bash
# Configuration SMTP (Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votreemail@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
SMTP_SECURE=0

# Port du serveur
PORT=3001

# Clé API pour l'extension
API_KEY=HYPEREMAIL123

# Secret JWT pour l'authentification
JWT_SECRET=change-me-to-something-secure

# Limite de destinataires par envoi
MAX_RECIPIENTS=100000

# Email API utilisateur (pour le stockage des listes)
API_USER_EMAIL=api@local
API_USER_PASS=api-local-pass
```

## ⚠️ Points Importants

### 1. Mot de Passe d'Application (PAS le mot de passe Gmail normal)
```
❌ MAUVAIS: Votre mot de passe Gmail habituel
✅ BON: Le mot de passe de 16 caractères généré
```

### 2. Pas de Guillemets
```
❌ MAUVAIS: SMTP_USER="votreemail@gmail.com"
✅ BON: SMTP_USER=votreemail@gmail.com
```

### 3. Pas d'Espaces Autour du =
```
❌ MAUVAIS: SMTP_USER = votreemail@gmail.com
✅ BON: SMTP_USER=votreemail@gmail.com
```

### 4. Gardez les Espaces dans le Mot de Passe
```
✅ BON: SMTP_PASS=abcd efgh ijkl mnop
✅ BON AUSSI: SMTP_PASS=abcdefghijklmnop (sans espaces)
```

## 🐛 Problèmes Courants

### Problème 1: "Mot de passe d'application non disponible"

**Cause:** Authentification à 2 facteurs non activée

**Solution:**
1. Allez sur https://myaccount.google.com/security
2. Activez "Validation en deux étapes"
3. Retournez sur https://myaccount.google.com/apppasswords
4. Créez le mot de passe d'application

### Problème 2: "Invalid credentials"

**Causes possibles:**
- ❌ Vous utilisez votre mot de passe Gmail normal
- ❌ Le mot de passe d'application est incorrect
- ❌ Il y a des guillemets autour du mot de passe

**Solution:**
1. Créez un NOUVEAU mot de passe d'application
2. Copiez-le exactement (avec ou sans espaces)
3. Collez-le dans `.env` SANS guillemets

### Problème 3: "Le fichier .env n'existe pas"

**Solution:**
```bash
# Vérifiez que vous êtes dans le bon dossier
pwd
# Devrait afficher: /Users/jamilaaitbouchnani/Downloads/HyperEmail-main

# Créez le fichier
cp env.example .env
```

### Problème 4: "SMTP_USER n'est pas défini"

**Cause:** Le fichier `.env` n'est pas lu

**Solution:**
```bash
# Vérifiez que le fichier existe
ls -la .env

# Vérifiez le contenu
cat .env

# Redémarrez le serveur
npm start
```

## 🧪 Test Final

### 1. Vérifier la configuration
```bash
npm run check
```

**Résultat attendu:**
```
✅ SMTP_USER = votr...com
✅ SMTP_PASS = abcd...mnop
✅ Configuration parfaite !
```

### 2. Démarrer le serveur
```bash
npm start
```

**Résultat attendu:**
```
╔════════════════════════════════════════════╗
║     HYPEREMAIL - Serveur démarré           ║
╚════════════════════════════════════════════╝

🚀 Serveur en cours d'exécution sur http://localhost:3001
```

### 3. Tester avec l'extension
1. Ouvrez l'extension
2. Vérifiez "Connecté" en vert ✅
3. Testez le scraping
4. Les emails devraient être envoyés ! 🎉

## 📋 Checklist Finale

Avant de continuer, vérifiez:

- [ ] Mot de passe d'application Gmail créé
- [ ] Mot de passe copié (16 caractères)
- [ ] Fichier `.env` créé (`cp env.example .env`)
- [ ] `SMTP_USER` configuré dans `.env`
- [ ] `SMTP_PASS` configuré dans `.env`
- [ ] Pas de guillemets autour des valeurs
- [ ] Configuration vérifiée (`npm run check`)
- [ ] Serveur démarré (`npm start`)
- [ ] Extension connectée (vert ✅)

## 🎉 C'est Fait !

Si toutes les étapes sont complétées:
- ✅ Gmail est configuré
- ✅ Le serveur peut envoyer des emails
- ✅ L'extension fonctionne
- ✅ Vous pouvez scraper et envoyer !

## 🚀 Prochaine Étape

**Testez le scraping:**
1. Allez sur un annuaire de mairies
2. Cochez "🔍 Scraping Profond"
3. Cliquez "Scraper Mairie"
4. Regardez les emails être envoyés ! 🎉

---

## 📞 Besoin d'Aide ?

### Documentation
- **COMMENCER_ICI.md** - Guide de démarrage
- **GUIDE_RAPIDE.md** - Configuration rapide
- **ENV_SETUP.md** - Configuration détaillée

### Commandes Utiles
```bash
npm run check      # Vérifier la configuration
npm start          # Démarrer le serveur
./test-server.sh   # Tester la connexion
```

---

**Version:** 1.7.0  
**Statut:** ⚠️ Configuration Requise  
**Action:** Suivez les 3 étapes ci-dessus ! 🚀
