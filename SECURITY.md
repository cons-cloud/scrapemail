# Sécurité - HyperEmail

## 🔒 Mesures de sécurité implémentées

### Protection du serveur

1. **Helmet.js** - Headers de sécurité HTTP
   - Content Security Policy (CSP)
   - X-Frame-Options (protection contre le clickjacking)
   - X-Content-Type-Options (protection contre le MIME sniffing)
   - HSTS (HTTP Strict Transport Security)
   - X-XSS-Protection

2. **Rate Limiting** - Protection contre les abus
   - Limite globale : 100 requêtes par 15 minutes par IP
   - Limite d'envoi d'emails : 50 emails par heure par IP
   - Messages d'erreur appropriés

3. **CORS** - Configuration stricte
   - Origines contrôlées
   - Méthodes HTTP limitées (GET, POST)
   - Headers autorisés spécifiques

4. **Validation des données**
   - Validation des emails (regex)
   - Validation des champs obligatoires
   - Limite de taille des fichiers (5MB)
   - Limite du nombre d'emails (100 max)
   - Sanitization HTML pour prévenir les injections XSS

5. **Gestion des erreurs**
   - Messages d'erreur génériques (pas de fuite d'informations)
   - Logging sécurisé côté serveur
   - Codes HTTP appropriés

### Protection côté client

1. **Validation des entrées**
   - Validation des emails
   - Validation de la longueur du mot de passe (min 8 caractères)
   - Validation du format CSV
   - Vérification de la taille des fichiers

2. **Timeout des requêtes**
   - Timeout de 30 secondes pour les requêtes API
   - Gestion des erreurs de timeout

3. **Sécurité des liens externes**
   - `rel="noopener noreferrer"` sur tous les liens externes
   - `target="_blank"` pour ouvrir dans un nouvel onglet

4. **Intégrité des ressources**
   - Integrity hash pour Font Awesome CDN
   - Preconnect et DNS prefetch pour les performances

## ⚠️ Recommandations de sécurité

### Pour les utilisateurs

1. **Mots de passe d'application**
   - ❌ N'utilisez JAMAIS votre mot de passe email principal
   - ✅ Utilisez un "App Password" (Gmail, Outlook, etc.)
   - ✅ Créez un nouveau mot de passe d'application pour chaque service

2. **Protection des identifiants**
   - Ne partagez jamais vos identifiants
   - Ne les stockez pas dans le code source
   - Utilisez des variables d'environnement en production

3. **Fichiers CSV**
   - Vérifiez le contenu avant l'upload
   - Ne dépassez pas 100 destinataires par envoi
   - Respectez les limites de votre fournisseur email

### Pour le déploiement en production

1. **Variables d'environnement**
   ```bash
   PORT=3000
   ALLOWED_ORIGINS=https://votredomaine.com
   NODE_ENV=production
   ```

2. **HTTPS obligatoire**
   - Utilisez toujours HTTPS en production
   - Configurez un certificat SSL/TLS valide

3. **Monitoring**
   - Surveillez les logs d'erreurs
   - Configurez des alertes pour les tentatives d'abus
   - Suivez les métriques de rate limiting

4. **Mises à jour**
   - Maintenez les dépendances à jour
   - Vérifiez régulièrement les vulnérabilités avec `npm audit`

## 🛡️ Conformité

### RGPD (Règlement Général sur la Protection des Données)

- Les identifiants email ne sont pas stockés sur le serveur
- Aucune donnée n'est conservée après l'envoi
- Les utilisateurs ont le contrôle total de leurs données

### Bonnes pratiques email

- Respect des limites d'envoi des fournisseurs
- Délai entre les envois (1 seconde)
- Messages d'erreur informatifs

## 🔍 Audit de sécurité

Pour vérifier les vulnérabilités :

```bash
npm audit
npm audit fix
```

## 📞 Signaler une vulnérabilité

Si vous découvrez une vulnérabilité de sécurité, veuillez :
1. Ne pas la divulguer publiquement
2. Contacter l'équipe de développement
3. Fournir des détails sur la vulnérabilité

## 📝 Changelog de sécurité

### Version 1.0.0
- ✅ Implémentation de Helmet.js
- ✅ Rate limiting global et par endpoint
- ✅ Validation et sanitization des données
- ✅ Protection CORS
- ✅ Gestion sécurisée des erreurs
- ✅ Timeout des requêtes
- ✅ Limites de fichiers et d'emails
