# Configuration des Variables d'Environnement

Pour que l'application puisse envoyer des emails, vous devez configurer les variables d'environnement suivantes.

## Créer un fichier .env

Créez un fichier `.env` à la racine du projet avec le contenu suivant:

```bash
# Configuration SMTP (Gmail recommandé)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votre.email@gmail.com
SMTP_PASS=votre_mot_de_passe_application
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

## Configuration Gmail

Pour utiliser Gmail, vous devez créer un **mot de passe d'application**:

1. Allez sur https://myaccount.google.com/apppasswords
2. Connectez-vous avec votre compte Gmail
3. Créez un nouveau mot de passe d'application
4. Copiez le mot de passe généré (16 caractères)
5. Utilisez ce mot de passe dans `SMTP_PASS`

## Démarrer le serveur

```bash
npm start
```

Le serveur démarrera sur http://localhost:3001

## Tester la connexion

1. Ouvrez l'extension Chrome
2. Sélectionnez "Local" dans le menu déroulant
3. Vérifiez que le statut affiche "Connecté" (vert)
4. Scrapez une page avec des emails
5. Les emails devraient être envoyés automatiquement

## Dépannage

### Le serveur ne démarre pas
- Vérifiez que le port 3001 n'est pas déjà utilisé
- Vérifiez que toutes les dépendances sont installées: `npm install`

### Les emails ne sont pas envoyés
- Vérifiez que le fichier `.env` existe et contient les bonnes valeurs
- Vérifiez que `SMTP_USER` et `SMTP_PASS` sont corrects
- Vérifiez les logs du serveur pour voir les erreurs

### L'extension ne se connecte pas au serveur
- Vérifiez que le serveur est démarré
- Vérifiez que l'URL dans l'extension est `http://localhost:3001`
- Ouvrez la console de l'extension (F12) pour voir les erreurs
