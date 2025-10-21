#!/bin/bash

echo "🔧 Configuration de Gmail..."
echo ""

# Vos identifiants
SMTP_USER="francedemocratie2@gmail.com"
SMTP_PASS="gukniiqmunegbckt"

# Mise à jour du fichier .env
sed -i '' "s/SMTP_USER=.*/SMTP_USER=$SMTP_USER/" .env
sed -i '' "s/SMTP_PASS=.*/SMTP_PASS=$SMTP_PASS/" .env

echo "✅ Configuration Gmail terminée !"
echo ""
echo "Vos identifiants:"
echo "  SMTP_USER: $SMTP_USER"
echo "  SMTP_PASS: ${SMTP_PASS:0:4}...${SMTP_PASS: -4}"
echo ""
echo "Vérification de la configuration..."
npm run check
