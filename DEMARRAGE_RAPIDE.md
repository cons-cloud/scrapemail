# 🚀 Démarrage Rapide - HyperEmail

## ⚡ Configuration en 5 Minutes

### 1️⃣ Créer le fichier `.env`

Copiez `env.example` vers `.env`:
```bash
cp env.example .env
```

Puis éditez `.env` et configurez:
```bash
SMTP_USER=francedemocratie2@gmail.com
SMTP_PASS=VOTRE_MOT_DE_PASSE_APPLICATION_GMAIL
```

### 2️⃣ Générer un mot de passe d'application Gmail

1. Allez sur: https://myaccount.google.com/apppasswords
2. Créez un mot de passe pour "HyperEmail"
3. Copiez le mot de passe (16 caractères)
4. Collez-le dans `SMTP_PASS` dans `.env`

### 3️⃣ Vérifier la configuration

```bash
npm run verify
```

Vous devriez voir:
```
✅ Configuration complète et valide!
🚀 Vous pouvez démarrer le serveur avec: npm start
```

### 4️⃣ Démarrer le serveur

```bash
npm start
```

### 5️⃣ Utiliser l'extension

1. Ouvrez Chrome
2. Chargez l'extension depuis le dossier `extension/`
3. Allez sur un site (ex: site de mairie)
4. Cliquez sur l'icône de l'extension
5. Sélectionnez "Local" dans le menu déroulant
6. Vérifiez que le statut affiche "Connecté" ✅
7. Cliquez sur "Scraper Mairies"

---

## 🎯 Ce qui se passe automatiquement

1. ✅ **Scraping**: L'extension extrait les emails de la page
2. ✅ **Stockage**: Les emails sont envoyés au serveur et stockés
3. ✅ **Envoi automatique**: Les emails sont immédiatement envoyés
4. ✅ **Copie Gmail**: Une copie BCC est envoyée à votre Gmail
5. ✅ **Logs**: Tous les envois sont enregistrés (pas de doublons)

---

## 📊 Suivre les envois en temps réel

Dans le terminal où tourne `npm start`, vous verrez:

```
🚀 Démarrage envoi automatique pour la liste 1 (15 destinataires)
✅ Email envoyé (SMTP) à contact@mairie-exemple.fr - ID: <...>
✅ Email envoyé (SMTP) à maire@ville-exemple.fr - ID: <...>
...
✅ Auto-send: liste 1 envoyée (15/15 succès)
📊 RAPPORT FINAL: 15 emails traités, 15 envoyés, 0 échecs
📈 Taux de succès: 100.00% | Temps estimé: 1min
```

---

## ❌ Problèmes Courants

### "SMTP non configuré"
→ Vérifiez que `SMTP_USER` et `SMTP_PASS` sont dans `.env`

### "Erreur d'authentification"
→ Régénérez un mot de passe d'application Gmail

### "Extension ne se connecte pas"
→ Vérifiez que le serveur tourne et sélectionnez "Local"

### "Pas de copie dans Gmail"
→ Attendez 2-3 minutes, actualisez Gmail

---

## 📖 Documentation Complète

Pour plus de détails, consultez:
- **CONFIGURATION_COMPLETE.md**: Guide complet de configuration
- **CONFIGURER_GMAIL.md**: Configuration Gmail détaillée

---

## 🆘 Support

Si `npm run verify` échoue, suivez les instructions affichées.

Si les emails ne s'envoient pas automatiquement:
1. Vérifiez les logs du serveur
2. Vérifiez que `SMTP_USER` et `SMTP_PASS` sont corrects
3. Testez avec `npm run verify`

---

**Temps de configuration**: ~5 minutes  
**Prérequis**: Node.js, npm, compte Gmail
