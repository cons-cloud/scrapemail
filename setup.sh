#!/bin/bash

echo "╔════════════════════════════════════════════╗"
echo "║   HYPEREMAIL - Configuration Rapide        ║"
echo "╚════════════════════════════════════════════╝"
echo ""

# Vérifier si Node.js est installé
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé. Veuillez l'installer depuis https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js détecté: $(node --version)"
echo ""

# Vérifier si npm est installé
if ! command -v npm &> /dev/null; then
    echo "❌ npm n'est pas installé."
    exit 1
fi

echo "✅ npm détecté: $(npm --version)"
echo ""

# Installer les dépendances
echo "📦 Installation des dépendances..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Erreur lors de l'installation des dépendances"
    exit 1
fi

echo "✅ Dépendances installées"
echo ""

# Vérifier si le fichier .env existe
if [ ! -f .env ]; then
    echo "⚠️  Le fichier .env n'existe pas."
    echo ""
    echo "📝 Création du fichier .env depuis env.example..."
    
    if [ -f env.example ]; then
        cp env.example .env
        echo "✅ Fichier .env créé"
        echo ""
        echo "⚠️  IMPORTANT: Vous devez éditer le fichier .env et configurer:"
        echo "   - SMTP_USER: votre email Gmail"
        echo "   - SMTP_PASS: votre mot de passe d'application Gmail"
        echo ""
        echo "Pour créer un mot de passe d'application Gmail:"
        echo "1. Allez sur https://myaccount.google.com/apppasswords"
        echo "2. Créez un nouveau mot de passe d'application"
        echo "3. Copiez-le dans SMTP_PASS du fichier .env"
        echo ""
        read -p "Appuyez sur Entrée pour ouvrir le fichier .env dans l'éditeur..."
        
        # Ouvrir le fichier .env dans l'éditeur par défaut
        if command -v nano &> /dev/null; then
            nano .env
        elif command -v vim &> /dev/null; then
            vim .env
        elif command -v vi &> /dev/null; then
            vi .env
        else
            echo "Veuillez éditer manuellement le fichier .env"
        fi
    else
        echo "❌ Le fichier env.example n'existe pas"
        exit 1
    fi
else
    echo "✅ Le fichier .env existe déjà"
fi

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║   Configuration terminée !                 ║"
echo "╚════════════════════════════════════════════╝"
echo ""
echo "Pour démarrer le serveur:"
echo "  npm start"
echo ""
echo "Le serveur sera accessible sur:"
echo "  http://localhost:3001"
echo ""
echo "Pour plus d'informations, consultez:"
echo "  - ENV_SETUP.md"
echo "  - CORRECTION_ENVOI_EMAILS.md"
echo ""
