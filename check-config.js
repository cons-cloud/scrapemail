#!/usr/bin/env node

/**
 * Script de vérification de la configuration HyperEmail
 * Vérifie que tous les paramètres nécessaires sont en place
 */

const fs = require('fs');
const path = require('path');

console.log('╔════════════════════════════════════════════╗');
console.log('║   HYPEREMAIL - Vérification Config         ║');
console.log('╚════════════════════════════════════════════╝');
console.log('');

let hasErrors = false;
let hasWarnings = false;

// Vérifier si le fichier .env existe
console.log('📋 Vérification du fichier .env...');
if (!fs.existsSync('.env')) {
    console.log('❌ Le fichier .env n\'existe pas');
    console.log('   → Exécutez: cp env.example .env');
    hasErrors = true;
} else {
    console.log('✅ Le fichier .env existe');
    
    // Charger les variables d'environnement
    require('dotenv').config();
    
    // Vérifier les variables critiques
    console.log('');
    console.log('🔍 Vérification des variables d\'environnement...');
    
    const requiredVars = [
        { name: 'SMTP_HOST', default: 'smtp.gmail.com' },
        { name: 'SMTP_PORT', default: '587' },
        { name: 'SMTP_USER', critical: true },
        { name: 'SMTP_PASS', critical: true },
        { name: 'PORT', default: '3001' },
        { name: 'API_KEY', default: 'HYPEREMAIL123' },
        { name: 'JWT_SECRET', default: 'change-me' }
    ];
    
    requiredVars.forEach(varInfo => {
        const value = process.env[varInfo.name];
        if (!value || value === '') {
            if (varInfo.critical) {
                console.log(`❌ ${varInfo.name} n'est pas défini (CRITIQUE)`);
                hasErrors = true;
            } else {
                console.log(`⚠️  ${varInfo.name} n'est pas défini (valeur par défaut: ${varInfo.default})`);
                hasWarnings = true;
            }
        } else if (varInfo.critical && (value.includes('votre') || value.includes('exemple'))) {
            console.log(`❌ ${varInfo.name} contient une valeur d'exemple`);
            console.log(`   Valeur actuelle: ${value.substring(0, 20)}...`);
            hasErrors = true;
        } else {
            const displayValue = varInfo.critical ? 
                `${value.substring(0, 4)}...${value.substring(value.length - 4)}` : 
                value;
            console.log(`✅ ${varInfo.name} = ${displayValue}`);
        }
    });
}

// Vérifier les dépendances
console.log('');
console.log('📦 Vérification des dépendances...');
if (!fs.existsSync('node_modules')) {
    console.log('❌ Le dossier node_modules n\'existe pas');
    console.log('   → Exécutez: npm install');
    hasErrors = true;
} else {
    console.log('✅ Les dépendances sont installées');
}

// Vérifier les fichiers de l'extension
console.log('');
console.log('🔌 Vérification de l\'extension...');
const extensionFiles = [
    'extension/manifest.json',
    'extension/popup.html',
    'extension/popup.js',
    'extension/contentScript.js',
    'extension/icon128.png'
];

extensionFiles.forEach(file => {
    if (!fs.existsSync(file)) {
        console.log(`❌ Fichier manquant: ${file}`);
        hasErrors = true;
    } else {
        console.log(`✅ ${file}`);
    }
});

// Vérifier le port
console.log('');
console.log('🔌 Vérification du port...');
const port = process.env.PORT || '3001';
console.log(`   Port configuré: ${port}`);

// Lire le fichier popup.js pour vérifier l'URL
const popupJsPath = 'extension/popup.js';
if (fs.existsSync(popupJsPath)) {
    const popupContent = fs.readFileSync(popupJsPath, 'utf8');
    if (popupContent.includes('localhost:3001')) {
        console.log('✅ L\'extension utilise le bon port (3001)');
    } else if (popupContent.includes('localhost:3000')) {
        console.log('❌ L\'extension utilise le mauvais port (3000)');
        console.log('   → Le fichier popup.js doit être mis à jour');
        hasErrors = true;
    } else {
        console.log('⚠️  Impossible de vérifier le port dans popup.js');
        hasWarnings = true;
    }
}

// Vérifier la base de données
console.log('');
console.log('💾 Vérification de la base de données...');
const dbPath = 'data/hyperemail.db';
if (!fs.existsSync('data')) {
    console.log('⚠️  Le dossier data n\'existe pas (sera créé au démarrage)');
    hasWarnings = true;
} else if (!fs.existsSync(dbPath)) {
    console.log('⚠️  La base de données n\'existe pas (sera créée au démarrage)');
    hasWarnings = true;
} else {
    console.log('✅ La base de données existe');
}

// Résumé
console.log('');
console.log('═══════════════════════════════════════════');
console.log('');

if (hasErrors) {
    console.log('❌ ERREURS DÉTECTÉES');
    console.log('');
    console.log('Veuillez corriger les erreurs ci-dessus avant de démarrer.');
    console.log('');
    console.log('Pour plus d\'aide, consultez:');
    console.log('  - GUIDE_RAPIDE.md');
    console.log('  - ENV_SETUP.md');
    console.log('');
    process.exit(1);
} else if (hasWarnings) {
    console.log('⚠️  AVERTISSEMENTS');
    console.log('');
    console.log('La configuration devrait fonctionner, mais vérifiez les avertissements.');
    console.log('');
    console.log('Pour démarrer le serveur:');
    console.log('  npm start');
    console.log('');
    process.exit(0);
} else {
    console.log('✅ CONFIGURATION PARFAITE !');
    console.log('');
    console.log('Tout est prêt pour démarrer.');
    console.log('');
    console.log('Pour démarrer le serveur:');
    console.log('  npm start');
    console.log('');
    console.log('Puis rechargez l\'extension Chrome et testez !');
    console.log('');
    process.exit(0);
}
