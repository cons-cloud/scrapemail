# 🚀 Guide Rapide - HyperEmail

## 📝 Ce qui a été corrigé

Votre extension et votre application n'envoyaient pas les emails à cause de **4 problèmes** qui sont maintenant **RÉSOLUS** ✅

1. ❌ Mauvais port (3000 au lieu de 3001)
2. ❌ Variable manquante dans le code
3. ❌ URL du serveur en dur
4. ❌ Pas de communication entre extension et popup

## ⚡ Démarrage en 5 Minutes

### Étape 1: Configuration Gmail (2 min)

1. Allez sur: https://myaccount.google.com/apppasswords
2. Connectez-vous avec votre compte Gmail
3. Cliquez sur "Créer" et donnez un nom (ex: "HyperEmail")
4. **Copiez le mot de passe** de 16 caractères généré

### Étape 2: Configuration du Serveur (1 min)

```bash
# Dans le dossier HyperEmail-main
cp env.example .env
```

Ouvrez le fichier `.env` et modifiez ces 2 lignes:
```
SMTP_USER=votre.email@gmail.com
SMTP_PASS=le_mot_de_passe_de_16_caracteres
```

### Étape 3: Démarrer (1 min)

```bash
npm install
npm start
```

Vous devriez voir:
```
╔════════════════════════════════════════════╗
║     HYPEREMAIL - Serveur démarré           ║
╚════════════════════════════════════════════╝

🚀 Serveur en cours d'exécution sur http://localhost:3001
```

### Étape 4: Recharger l'Extension (30 sec)

1. Ouvrez Chrome
2. Allez dans `chrome://extensions/`
3. Trouvez "HyperEmail Scraper"
4. Cliquez sur le bouton 🔄 "Recharger"

### Étape 5: Tester (30 sec)

1. Cliquez sur l'icône de l'extension
2. Vérifiez que **"Connecté"** s'affiche en **VERT** ✅
3. Allez sur une page avec des emails
4. Cliquez sur **"Scraper Mairies"**
5. Regardez les emails être envoyés ! 🎉

## ✅ Comment Savoir si Ça Marche ?

### Dans l'Extension
Vous verrez ces messages:
```
⏳ Envoi de X emails au serveur...
✅ X emails envoyés avec succès au serveur
```

### Dans le Terminal (Serveur)
Vous verrez:
```
📧 Début d'envoi de X emails...
📦 Traitement en Y lots de 50 emails
✅ Email envoyé à exemple@mail.com
📊 RAPPORT FINAL: X emails traités, Y envoyés
```

## 🆘 Problèmes Courants

### "Erreur de connexion"
➡️ Le serveur n'est pas démarré
```bash
npm start
```

### "Configuration SMTP manquante"
➡️ Le fichier `.env` n'existe pas ou est vide
```bash
cp env.example .env
# Puis éditez-le avec vos identifiants
```

### "Token invalide" ou "Erreur SMTP"
➡️ Le mot de passe Gmail est incorrect
1. Vérifiez que vous avez copié le bon mot de passe (16 caractères)
2. Vérifiez qu'il n'y a pas d'espaces avant/après
3. Créez un nouveau mot de passe d'application si nécessaire

### L'extension affiche "Non connecté"
➡️ Vérifiez que:
1. Le serveur est démarré (`npm start`)
2. L'URL est bien `http://localhost:3001`
3. Vous avez rechargé l'extension

## 📊 Exemple de Fichier .env

```bash
# Vos identifiants Gmail
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votreemail@gmail.com
SMTP_PASS=abcd efgh ijkl mnop

# Configuration (ne pas modifier)
PORT=3001
API_KEY=HYPEREMAIL123
JWT_SECRET=change-me-to-something-secure
MAX_RECIPIENTS=100000
API_USER_EMAIL=api@local
API_USER_PASS=api-local-pass
```

## 🎯 Flux Complet

```
Vous ouvrez une page web
         ↓
Vous cliquez sur "Scraper Mairies"
         ↓
L'extension extrait les emails de la page
         ↓
Les emails sont envoyés au serveur (localhost:3001)
         ↓
Le serveur les stocke dans la base de données
         ↓
Le serveur envoie les emails via Gmail
         ↓
Vous recevez une confirmation ✅
```

## 📞 Besoin d'Aide ?

1. **Vérifiez les logs du serveur** dans votre terminal
2. **Ouvrez la console de l'extension** (clic droit sur l'icône → Inspecter)
3. **Lisez les messages d'erreur** - ils indiquent souvent le problème

## 🎉 C'est Tout !

Votre application est maintenant **100% fonctionnelle**.

Les emails scrapés seront automatiquement envoyés ! 🚀

---

**Besoin de plus de détails ?**
- `CORRECTION_ENVOI_EMAILS.md` - Documentation technique complète
- `ENV_SETUP.md` - Guide de configuration avancé
- `RESUME_CORRECTIONS.md` - Détails des corrections apportées
