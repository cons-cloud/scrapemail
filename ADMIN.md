Administration & déploiement rapide

Créer un compte admin localement

Un script est fourni pour créer un compte admin (génère un mot de passe si non fourni) :

PowerShell examples:

# Option 1: fournir email et mot de passe
node tools/create_admin.js admin@example.com MonMotDePasseSecurise

# Option 2: créer automatiquement en lisant ADMIN_EMAIL / ADMIN_PASS
$env:ADMIN_EMAIL='Tazlouya@gmaail.com'; $env:ADMIN_PASS='changeme'; node tools/create_admin_auto.js

Le script `create_admin_auto.js` (outil) crée un utilisateur admin et imprime le mot de passe si généré.

Utiliser SendGrid pour l'envoi (recommandé)

1. Créez un compte SendGrid et récupérez l'API key.
2. Définissez la variable d'environnement `SENDGRID_API_KEY` et `SENDGRID_FROM` (adresse d'expéditeur) avant de démarrer le serveur.

PowerShell example:

$env:SENDGRID_API_KEY='SG.xxxxx'
$env:SENDGRID_FROM='votre@domaine.com'
$env:JWT_SECRET='une_valeur_secrete'
npm start

Avec SendGrid configuré, l'extension/popup n'a plus besoin d'envoyer le mot de passe SMTP — il suffira d'utiliser la connexion JWT pour que le serveur envoie les emails via SendGrid.

Notes de sécurité

- Toujours définir `JWT_SECRET` en production.
- Préférer un secret manager pour `DATABASE_URL` et `SENDGRID_API_KEY`.
- Utiliser HTTPS en production et limiter `ALLOWED_ORIGINS`.
