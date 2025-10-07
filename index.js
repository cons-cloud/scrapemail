const fs = require('fs');
const csv = require('csv-parser');
const nodemailer = require('nodemailer');
const config = require('./config');

// Fonction pour créer le transporteur email
function createEmailTransporter() {
  return nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: {
      user: config.email.user,
      pass: config.email.pass,
    },
  });
}

// Fonction pour envoyer un email
async function sendEmail(transporter, emailData) {
  const mailOptions = {
    from: config.email.user,
    to: emailData.email,
    subject: emailData.sujet,
    text: emailData.message,
    html: `<p>${emailData.message}</p>`,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email envoyé à ${emailData.nom} (${emailData.email})`);
    console.log(`   Message ID: ${info.messageId}`);
    return { success: true, email: emailData.email };
  } catch (error) {
    console.error(`❌ Erreur lors de l'envoi à ${emailData.email}:`, error.message);
    return { success: false, email: emailData.email, error: error.message };
  }
}

// Fonction pour lire le CSV et envoyer les emails
async function sendEmailsFromCSV() {
  const transporter = createEmailTransporter();
  const emails = [];
  
  console.log('📧 Démarrage du programme d\'envoi d\'emails...\n');
  console.log(`📄 Lecture du fichier: ${config.csvFilePath}\n`);

  // Lire le fichier CSV
  return new Promise((resolve, reject) => {
    fs.createReadStream(config.csvFilePath)
      .pipe(csv())
      .on('data', (row) => {
        emails.push(row);
      })
      .on('end', async () => {
        console.log(`📊 ${emails.length} email(s) trouvé(s) dans le fichier CSV\n`);
        
        const results = {
          total: emails.length,
          success: 0,
          failed: 0,
          errors: [],
        };

        // Envoyer les emails un par un avec un délai
        for (let i = 0; i < emails.length; i++) {
          const emailData = emails[i];
          console.log(`\n[${i + 1}/${emails.length}] Envoi en cours...`);
          
          const result = await sendEmail(transporter, emailData);
          
          if (result.success) {
            results.success++;
          } else {
            results.failed++;
            results.errors.push({ email: result.email, error: result.error });
          }

          // Attendre avant d'envoyer le prochain email
          if (i < emails.length - 1) {
            await new Promise(resolve => setTimeout(resolve, config.delayBetweenEmails));
          }
        }

        // Afficher le résumé
        console.log('\n' + '='.repeat(50));
        console.log('📊 RÉSUMÉ');
        console.log('='.repeat(50));
        console.log(`Total d'emails: ${results.total}`);
        console.log(`✅ Envoyés avec succès: ${results.success}`);
        console.log(`❌ Échecs: ${results.failed}`);
        
        if (results.errors.length > 0) {
          console.log('\n❌ Détails des erreurs:');
          results.errors.forEach((err, idx) => {
            console.log(`   ${idx + 1}. ${err.email}: ${err.error}`);
          });
        }
        
        console.log('='.repeat(50));
        resolve(results);
      })
      .on('error', (error) => {
        console.error('❌ Erreur lors de la lecture du fichier CSV:', error);
        reject(error);
      });
  });
}

// Vérifier la configuration avant de démarrer
function checkConfiguration() {
  if (config.email.user === 'votre.email@gmail.com' || 
      config.email.pass === 'votre_mot_de_passe_application') {
    console.error('⚠️  ATTENTION: Vous devez configurer vos identifiants email dans config.js');
    console.error('   Pour Gmail, créez un "App Password" sur: https://myaccount.google.com/apppasswords');
    return false;
  }
  
  if (!fs.existsSync(config.csvFilePath)) {
    console.error(`⚠️  ATTENTION: Le fichier CSV n'existe pas: ${config.csvFilePath}`);
    return false;
  }
  
  return true;
}

// Point d'entrée principal
async function main() {
  console.log('╔════════════════════════════════════════════╗');
  console.log('║     HYPEREMAIL - Envoi automatique         ║');
  console.log('╚════════════════════════════════════════════╝\n');
  
  if (!checkConfiguration()) {
    console.log('\n❌ Configuration invalide. Veuillez corriger les erreurs ci-dessus.');
    process.exit(1);
  }
  
  try {
    await sendEmailsFromCSV();
    console.log('\n✅ Programme terminé avec succès!');
  } catch (error) {
    console.error('\n❌ Erreur fatale:', error);
    process.exit(1);
  }
}

// Exécuter le programme
if (require.main === module) {
  main();
}

module.exports = { sendEmailsFromCSV, sendEmail, createEmailTransporter };
