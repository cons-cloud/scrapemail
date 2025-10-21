# 🚂 Déploiement sur Railway (Production)

## ✅ Oui, Ça Fonctionne en Production !

Votre application est **100% compatible** avec Railway et fonctionne déjà en production sur:
```
https://emailhyper-production.up.railway.app
```

## 🎯 Pourquoi Railway ?

- ✅ **Gratuit** (500 heures/mois)
- ✅ **Automatique** (déploiement en un clic)
- ✅ **Scalable** (s'adapte à la charge)
- ✅ **PostgreSQL** inclus
- ✅ **HTTPS** automatique
- ✅ **Logs** en temps réel

## 🚀 Déploiement Initial

### Étape 1: Créer un Compte Railway

1. Allez sur https://railway.app
2. Cliquez sur "Start a New Project"
3. Connectez-vous avec GitHub

### Étape 2: Déployer depuis GitHub

1. Cliquez sur "Deploy from GitHub repo"
2. Sélectionnez votre repository `HyperEmail-main`
3. Railway détecte automatiquement Node.js
4. Cliquez sur "Deploy"

### Étape 3: Ajouter PostgreSQL

1. Dans votre projet Railway, cliquez sur "+ New"
2. Sélectionnez "Database" → "PostgreSQL"
3. Railway crée automatiquement la base de données
4. La variable `DATABASE_URL` est ajoutée automatiquement

### Étape 4: Configurer les Variables d'Environnement

Dans Railway, allez dans "Variables" et ajoutez:

```bash
# SMTP Gmail
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votre.email@gmail.com
SMTP_PASS=votre_mot_de_passe_application

# Configuration
PORT=3001
API_KEY=HYPEREMAIL123
JWT_SECRET=votre-secret-securise-production
MAX_RECIPIENTS=100000

# API User
API_USER_EMAIL=api@production
API_USER_PASS=mot-de-passe-securise

# Optionnel: SendGrid pour meilleure délivrabilité
SENDGRID_API_KEY=votre_cle_sendgrid
SENDGRID_FROM=votre.email@gmail.com
```

### Étape 5: Déployer

1. Railway déploie automatiquement
2. Attendez ~2 minutes
3. Votre app est en ligne ! 🎉

## 🔧 Configuration de l'Extension

### Pour Utiliser le Serveur Railway

1. Ouvrez l'extension
2. Sélectionnez **"En ligne (Railway)"** dans le menu déroulant
3. Vérifiez que "Connecté" s'affiche en vert ✅
4. Scrapez normalement !

### Basculer entre Local et Railway

L'extension se souvient de votre choix:
- **Local** → `http://localhost:3001`
- **Railway** → `https://emailhyper-production.up.railway.app`

## 📊 Vérifier le Déploiement

### Test 1: Health Check

```bash
curl https://emailhyper-production.up.railway.app/api/health
```

Réponse attendue:
```json
{
  "status": "ok",
  "message": "Server is running"
}
```

### Test 2: Depuis l'Extension

1. Ouvrez l'extension
2. Sélectionnez "Railway"
3. Le statut doit afficher "Connecté" en vert

### Test 3: Logs Railway

1. Allez dans votre projet Railway
2. Cliquez sur "Deployments"
3. Cliquez sur le dernier déploiement
4. Vérifiez les logs

Vous devriez voir:
```
╔════════════════════════════════════════════╗
║     HYPEREMAIL - Serveur démarré           ║
╚════════════════════════════════════════════╝

🚀 Serveur en cours d'exécution sur http://localhost:3001
```

## 🔐 Sécurité en Production

### Variables Sensibles

**NE JAMAIS** commiter dans Git:
- ❌ Mots de passe SMTP
- ❌ Clés API
- ❌ Secrets JWT
- ❌ Tokens

**TOUJOURS** utiliser les variables d'environnement Railway.

### HTTPS

Railway fournit automatiquement:
- ✅ Certificat SSL gratuit
- ✅ HTTPS activé par défaut
- ✅ Redirection HTTP → HTTPS

### Rate Limiting

L'application inclut déjà:
- ✅ Limite de 100 requêtes/15min par IP
- ✅ Limite de 50 emails/heure par IP
- ✅ Protection contre les abus

## 📈 Monitoring

### Logs en Temps Réel

Dans Railway:
1. Allez dans votre projet
2. Cliquez sur "Deployments"
3. Sélectionnez le déploiement actif
4. Les logs s'affichent en temps réel

### Métriques

Railway affiche automatiquement:
- 📊 CPU usage
- 💾 Memory usage
- 🌐 Network traffic
- ⏱️ Response time

## 🔄 Mises à Jour

### Déploiement Automatique

Railway redéploie automatiquement quand vous:
1. Poussez du code sur GitHub
2. Modifiez les variables d'environnement
3. Cliquez sur "Redeploy"

### Rollback

Si un déploiement échoue:
1. Allez dans "Deployments"
2. Trouvez un déploiement qui fonctionne
3. Cliquez sur "Redeploy"

## 💰 Coûts

### Plan Gratuit (Hobby)

- ✅ 500 heures/mois
- ✅ 512 MB RAM
- ✅ 1 GB stockage
- ✅ PostgreSQL inclus

**Suffisant pour:**
- Développement
- Tests
- Usage personnel
- Petits projets

### Plan Payant (Pro)

Si vous dépassez les limites:
- 💵 $5/mois
- ✅ Heures illimitées
- ✅ 8 GB RAM
- ✅ Support prioritaire

## 🐛 Dépannage

### L'application ne démarre pas

**Vérifiez:**
1. Les logs Railway
2. Les variables d'environnement
3. Que `DATABASE_URL` est définie

**Solution:**
```bash
# Dans les logs, cherchez les erreurs
# Vérifiez que toutes les variables sont définies
```

### "Configuration SMTP manquante"

**Cause:** Variables SMTP non définies

**Solution:**
1. Allez dans "Variables"
2. Ajoutez `SMTP_USER` et `SMTP_PASS`
3. Redéployez

### L'extension ne se connecte pas

**Cause:** URL incorrecte ou serveur down

**Solution:**
1. Vérifiez l'URL: `https://emailhyper-production.up.railway.app`
2. Testez avec `curl`
3. Vérifiez les logs Railway

### Emails non envoyés

**Cause:** Limites Gmail dépassées

**Solution:**
1. Utilisez SendGrid (recommandé pour la production)
2. Ajoutez `SENDGRID_API_KEY` dans les variables
3. Redéployez

## 🎯 Bonnes Pratiques

### 1. Utilisez SendGrid en Production

Gmail a des limites strictes (500 emails/jour). Pour la production:

```bash
# Variables Railway
SENDGRID_API_KEY=votre_cle_sendgrid
SENDGRID_FROM=votre.email@gmail.com
```

### 2. Sécurisez JWT_SECRET

Générez un secret fort:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Activez les Logs

Les logs sont essentiels pour déboguer:
- Vérifiez-les régulièrement
- Cherchez les erreurs
- Surveillez les performances

### 4. Sauvegardez la Base de Données

Railway sauvegarde automatiquement PostgreSQL, mais:
- Exportez régulièrement les données importantes
- Testez la restauration

## 📚 Ressources

- **Railway Docs:** https://docs.railway.app
- **Support Railway:** https://railway.app/help
- **SendGrid:** https://sendgrid.com
- **PostgreSQL:** https://www.postgresql.org/docs/

## 🎉 Résumé

Votre application fonctionne **parfaitement** en production sur Railway:

✅ Déploiement automatique  
✅ HTTPS inclus  
✅ PostgreSQL inclus  
✅ Logs en temps réel  
✅ Gratuit (500h/mois)  
✅ Scalable  

**Prochaine étape:** Déployez et testez ! 🚀

---

**URL Production:** https://emailhyper-production.up.railway.app  
**Version:** 1.7.0  
**Statut:** ✅ Production Ready
