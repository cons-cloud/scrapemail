#!/usr/bin/env node

/**
 * Script de vérification de la configuration HyperEmail
 * Vérifie que toutes les variables d'environnement sont correctement configurées
 */

require('dotenv').config();
const nodemailer = require('nodemailer');

console.log('\n╔════════════════════════════════════════════╗');
console.log('║   VÉRIFICATION CONFIGURATION HYPEREMAIL    ║');
console.log('╚════════════════════════════════════════════╝\n');

let errors = 0;
let warnings = 0;

// Vérification des variables d'environnement
console.log('📋 Vérification des variables d\'environnement...\n');

const requiredVars = {
    'SMTP_USER': process.env.SMTP_USER,
    'SMTP_PASS': process.env.SMTP_PASS,
    'SMTP_HOST': process.env.SMTP_HOST || 'smtp.gmail.com',
    'SMTP_PORT': process.env.SMTP_PORT || '587',
    'API_KEY': process.env.API_KEY || 'HYPEREMAIL123',
    'JWT_SECRET': process.env.JWT_SECRET || 'change-me'
};

const optionalVars = {
    'PORT': process.env.PORT || '3001',
    'MAX_RECIPIENTS': process.env.MAX_RECIPIENTS || '100000',
    'API_USER_EMAIL': process.env.API_USER_EMAIL || 'api@local',
    'API_USER_PASS': process.env.API_USER_PASS || 'api-local-pass'
};

// Vérifier les variables requises
for (const [key, value] of Object.entries(requiredVars)) {
    if (!value || value === 'change-me' || value === 'votre.email@gmail.com' || value === 'votre_mot_de_passe_application') {
        console.log(`❌ ${key}: MANQUANT ou NON CONFIGURÉ`);
        errors++;
        
        if (key === 'SMTP_USER') {
            console.log('   → Configurez votre email Gmail complet (ex: francedemocratie2@gmail.com)\n');
        } else if (key === 'SMTP_PASS') {
            console.log('   → Générez un mot de passe d\'application Gmail:');
            console.log('   → https://myaccount.google.com/apppasswords\n');
        } else if (key === 'JWT_SECRET') {
            console.log('   → Changez "change-me" par une chaîne aléatoire sécurisée\n');
        }
    } else {
        console.log(`✅ ${key}: ${key === 'SMTP_PASS' ? '********' : value}`);
    }
}

// Vérifier les variables optionnelles
console.log('\n📝 Variables optionnelles:\n');
for (const [key, value] of Object.entries(optionalVars)) {
    console.log(`ℹ️  ${key}: ${value}`);
}

// Test de connexion SMTP
if (requiredVars.SMTP_USER && requiredVars.SMTP_PASS && 
    requiredVars.SMTP_USER !== 'votre.email@gmail.com' && 
    requiredVars.SMTP_PASS !== 'votre_mot_de_passe_application') {
    
    console.log('\n🔌 Test de connexion SMTP...\n');
    
    const transporter = nodemailer.createTransport({
        host: requiredVars.SMTP_HOST,
        port: parseInt(requiredVars.SMTP_PORT, 10),
        secure: false,
        auth: {
            user: requiredVars.SMTP_USER,
            pass: requiredVars.SMTP_PASS
        }
    });
    
    transporter.verify()
        .then(() => {
            console.log('✅ Connexion SMTP réussie!');
            console.log(`   → Serveur: ${requiredVars.SMTP_HOST}:${requiredVars.SMTP_PORT}`);
            console.log(`   → Utilisateur: ${requiredVars.SMTP_USER}`);
            printSummary();
        })
        .catch((error) => {
            console.log('❌ Erreur de connexion SMTP:');
            console.log(`   → ${error.message}`);
            console.log('\n💡 Solutions possibles:');
            console.log('   1. Vérifiez que l\'authentification à 2 facteurs est activée sur Gmail');
            console.log('   2. Générez un nouveau mot de passe d\'application Gmail');
            console.log('   3. Vérifiez que SMTP_USER et SMTP_PASS sont corrects dans .env');
            console.log('   4. Vérifiez votre connexion internet');
            errors++;
            printSummary();
        });
} else {
    console.log('\n⚠️  Test SMTP ignoré (variables SMTP non configurées)\n');
    warnings++;
    printSummary();
}

function printSummary() {
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║              RÉSUMÉ                        ║');
    console.log('╚════════════════════════════════════════════╝\n');
    
    if (errors === 0 && warnings === 0) {
        console.log('✅ Configuration complète et valide!');
        console.log('\n🚀 Vous pouvez démarrer le serveur avec: npm start');
    } else {
        if (errors > 0) {
            console.log(`❌ ${errors} erreur(s) trouvée(s)`);
            console.log('   → Corrigez les erreurs ci-dessus avant de démarrer');
        }
        if (warnings > 0) {
            console.log(`⚠️  ${warnings} avertissement(s)`);
        }
        console.log('\n📖 Consultez CONFIGURATION_COMPLETE.md pour plus d\'aide');
    }
    
    console.log('\n');
    process.exit(errors > 0 ? 1 : 0);
}
