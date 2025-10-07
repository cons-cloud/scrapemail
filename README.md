# HyperEmail - Envoi automatique d'emails 📧

Application web moderne avec une interface graphique magnifique pour envoyer automatiquement des emails personnalisés à partir d'un fichier CSV.

## ✨ Fonctionnalités

- 🎨 **Interface web moderne** avec design gradient et animations
- 📁 **Upload de fichier CSV** par glisser-déposer ou sélection
- 👁️ **Aperçu en temps réel** des emails avant envoi
- 📊 **Suivi de progression** avec statistiques en direct
- ✅ **Rapport détaillé** des envois réussis et échoués
- 🔒 **Sécurisé** - Helmet.js, Rate Limiting, Validation des données
- 📱 **Responsive** - Optimisé pour mobile, tablette et desktop
- ⚡ **Performant** - Optimisations de chargement et cache
- 🛡️ **Protégé** - Protection contre XSS, CSRF, et injections

## 📋 Prérequis

- Node.js installé sur votre machine
- Un compte email (Gmail recommandé)
- Les dépendances npm installées

## 🚀 Installation

1. Installez les dépendances :
```bash
npm install
```

## 🎯 Utilisation

### Mode Interface Web (Recommandé)

1. Démarrez le serveur :
```bash
npm start
```

2. Ouvrez votre navigateur à l'adresse : `http://localhost:3000`

3. Dans l'interface :
   - Configurez vos identifiants email
   - Uploadez votre fichier CSV
   - Prévisualisez les emails
   - Cliquez sur "Envoyer les emails"
   - Suivez la progression en temps réel

### Mode Ligne de Commande (CLI)

Si vous préférez utiliser la ligne de commande :
```bash
npm run cli
```

## 🐳 Déploiement avec Docker (exemple)

Un fichier `Dockerfile` et `docker-compose.yml` sont fournis pour lancer l'application avec une base Postgres locale.

1. Construire et démarrer :
```bash
npm run docker:up
```

2. Arrêter et supprimer les services :
```bash
npm run docker:down
```

## 🎉 Déploiement sur Vercel

Pour déployer sur Vercel (commande automatisée via GitHub Actions), procédez ainsi:

1. Sur Vercel, créez un nouveau projet et connectez-le à ce dépôt GitHub.
2. Dans les **Settings > Environment Variables** du projet Vercel (ou dans les secrets GitHub), ajoutez les variables suivantes:
   - VERCEL_TOKEN (token d'accès)
   - VERCEL_ORG_ID
   - VERCEL_PROJECT_ID
   - JWT_SECRET (secret JWT pour la production)
   - DATABASE_URL (Postgres connection string) — recommandé pour production
   - SENDGRID_API_KEY (si vous utilisez SendGrid)
   - SENDGRID_FROM (adresse d'expéditeur si vous utilisez SendGrid)
   - API_KEY (optionnel, pour appels API sans JWT)

3. Poussez vos changements sur la branche `main`. Le workflow GitHub Actions `.github/workflows/deploy-vercel.yml` déclenchera automatiquement un déploiement en production.

Notes:
- `vercel.json` est inclus pour indiquer à Vercel d'exécuter `server.js` comme fonction Node. Le script `start` dans `package.json` est `node server.js`.
- Pour la mise en production complète, configurez SPF/DKIM sur votre domaine pour éviter que les emails soient marqués comme spam.

Le `docker-compose.yml` configure une base Postgres et passe `DATABASE_URL` à l'application. Avant un déploiement réel, mettez des secrets réels dans des variables d'environnement et configurez TLS/HTTPS côté reverse proxy.


## ⚙️ Configuration

### 1. Configurer vos identifiants email

Ouvrez le fichier `config.js` et modifiez les paramètres suivants :

```javascript
user: 'votre.email@gmail.com',
pass: 'votre_mot_de_passe_application',
```

### 2. Pour Gmail - Créer un App Password

⚠️ **Important** : N'utilisez PAS votre mot de passe Gmail normal !

4. Copiez le mot de passe généré (16 caractères)
5. Utilisez ce mot de passe dans `config.js`


Le fichier `emails.csv` doit avoir cette structure :

```csv
email,nom,sujet,message
marie.martin@example.com,Marie Martin,Confirmation,"Bonjour Marie, votre inscription est confirmée."
```

**Colonnes requises :**
- `email` : L'adresse email du destinataire
- `nom` : Le nom du destinataire
- `sujet` : Le sujet de l'email
- `message` : Le contenu du message

## 📧 Utilisation

Exécutez le programme :

```bash
node index.js
```

Le programme va :
1. Lire le fichier `emails.csv`
2. Envoyer un email personnalisé à chaque destinataire
3. Afficher un résumé des envois (succès/échecs)

## 📁 Structure du projet

```
HyperEmail/
├── server.js         # Serveur Express (API)
├── index.js          # Script CLI (ligne de commande)
├── config.js         # Configuration pour le mode CLI
├── public/           # Interface web
│   ├── index.html    # Page principale
│   ├── styles.css    # Styles et animations
│   └── app.js        # JavaScript frontend
├── emails.csv        # Fichier CSV exemple
├── package.json      # Dépendances npm
└── README.md         # Ce fichier
```

## 🔧 Configuration avancée

Dans `config.js`, vous pouvez modifier :

- `delayBetweenEmails` : Délai entre chaque email (en ms)
- `csvFilePath` : Chemin vers votre fichier CSV
- Configuration SMTP pour d'autres services email

### Autres services email

**Outlook/Hotmail :**
```javascript
host: 'smtp-mail.outlook.com',
port: 587,
```

**Yahoo :**
```javascript
host: 'smtp.mail.yahoo.com',
port: 587,
```

## ⚠️ Sécurité

- ❌ Ne partagez JAMAIS votre `config.js` avec vos vrais identifiants
- ✅ Utilisez des App Passwords, pas votre mot de passe principal
- ✅ Ajoutez `config.js` à `.gitignore` si vous utilisez Git

## 🐛 Dépannage

### Erreur d'authentification
- Vérifiez que vous utilisez un App Password (pas votre mot de passe normal)
- Activez "Accès moins sécurisé" si nécessaire (Gmail)

### Emails non reçus
- Vérifiez les dossiers spam
- Respectez les limites d'envoi de votre fournisseur email
- Augmentez le délai entre les emails

### Erreur de lecture CSV
- Vérifiez que le fichier `emails.csv` existe
- Vérifiez le format du CSV (virgules, guillemets)

## 📊 Exemple de sortie

```
╔════════════════════════════════════════════╗
║     HYPEREMAIL - Envoi automatique         ║
╚════════════════════════════════════════════╝

📧 Démarrage du programme d'envoi d'emails...
📄 Lecture du fichier: ./emails.csv
📊 3 email(s) trouvé(s) dans le fichier CSV

[1/3] Envoi en cours...
✅ Email envoyé à Jean Dupont (jean.dupont@example.com)

[2/3] Envoi en cours...
✅ Email envoyé à Marie Martin (marie.martin@example.com)

==================================================
📊 RÉSUMÉ
==================================================
Total d'emails: 3
✅ Envoyés avec succès: 3
❌ Échecs: 0
==================================================
```

## 🔒 Sécurité

L'application implémente plusieurs mesures de sécurité :
- **Helmet.js** pour les headers HTTP sécurisés
- **Rate Limiting** (100 req/15min, 50 emails/heure)
- **Validation et sanitization** des données
- **Protection CORS** avec origines contrôlées
- **Timeout des requêtes** (30 secondes)
- **Limites de fichiers** (5MB max, 100 emails max)

Consultez [SECURITY.md](SECURITY.md) pour plus de détails.

## 📱 Responsive Design

L'interface s'adapte automatiquement à tous les écrans :
- 📱 **Mobile** (320px - 480px) - Interface optimisée tactile
- 📱 **Tablette** (481px - 768px) - Layout adaptatif
- 💻 **Desktop** (769px - 1024px) - Expérience complète
- 🖥️ **Large Desktop** (1025px+) - Interface spacieuse

## ⚡ Performances

- Preconnect et DNS prefetch pour les CDN
- Cache statique (1 jour)
- Compression des assets
- Lazy loading des ressources
- Optimisation des animations CSS

## 📝 Licence

ISC

## 👨‍💻 Support

Pour toute question ou problème, consultez la documentation de :
- [Nodemailer](https://nodemailer.com/)
- [csv-parser](https://www.npmjs.com/package/csv-parser)
- [Express](https://expressjs.com/)
- [Helmet.js](https://helmetjs.github.io/)

## 👥 Crédits

Développé par **[WebConsulting](https://webconsulting.vercel.app)**

## 🧩 Extension Chrome - Scraper

Vous trouverez une extension Chrome minimale dans le dossier `extension/`. Elle ajoute un popup avec deux boutons :

- `Scraper Mairie` : extrait les emails, téléphones et adresses trouvés sur la page active et télécharge un CSV.
- `Scraper Autres` : extrait uniquement les emails appartenant à domaines gouvernementaux (ex: `.gouv.fr`, `.justice.fr`).

Chargement de l'extension en mode développeur :

1. Ouvrez Chrome -> Extensions -> Mode développeur (en haut à droite)
2. Cliquez sur "Charger l'extension non empaquetée"
3. Sélectionnez le dossier `extension/` du projet

Limites et avertissements :

- Le scraper est heuristique et peut manquer des éléments ou produire des faux positifs.
- Respectez la loi et les conditions d'utilisation des sites web : ne scrapez pas de données personnelles sans autorisation.
- L'envoi d'emails en masse doit respecter les règles anti-spam (consentement, mentions légales, désabonnement).

## ⚖️ Important — éthique et conformité

Je ne peux pas aider à contourner des protections, à réaliser du scraping intrusif ou à envoyer des emails non sollicités en violation des lois (RGPD, CNIL, CAN-SPAM, etc.).

Ce dépôt contient des outils qui peuvent être utilisés légitimement (contact public, notifications autorisées). Assurez-vous d'avoir le droit d'utiliser les adresses collectées.
