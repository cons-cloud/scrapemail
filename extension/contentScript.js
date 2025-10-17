// Content script: extract emails, phones, addresses from DOM

const extractEmails = (text) => {
  const re = /[a-zA    fetch('http://localhost:3001/api/pending-list', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': 'HYPEREMAIL123'
      },
      body: JSON.stringify({
        mode: mode,
        name: 'Scraping ' + new Date().toLocaleString(),
        rows: dataToSend
      })
    }).then(r => r.json()).then(resp => {
      chrome.runtime.sendMessage({
        action: 'updateStatus',
        status: `✓ ${dataToSend.length} emails envoyés au serveur pour traitement`
      });
      console.log('Envoi automatique terminé', resp);
    }).catch(err => {
      chrome.runtime.sendMessage({
        action: 'updateStatus',
        status: `❌ Erreur: ${err.message}`
      });
      console.error('Erreur lors de l'envoi automatique', err);zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  return text.match(re) || [];
};

const extractPhones = (text) => {
  // Simple FR phone number patterns
  const re = /(?:(\+33|0)\s*[1-9](?:[\s.-]*\d{2}){4})/g;
  return text.match(re) || [];
};

const extractMairieInfo = (doc) => {
  // Extract specific mairie information: city name, mayor, address, phone
  const mairieData = [];
  
  // Look for mairie-related elements
  const mairieElements = Array.from(doc.querySelectorAll('*')).filter(el => {
    const text = el.innerText || '';
    return /mairie|maire|conseil municipal|hôtel de ville/i.test(text) && text.length < 1000;
  });
  
  mairieElements.forEach(el => {
    const text = el.innerText || '';
    const cityMatch = text.match(/mairie de ([^,\n]+)|ville de ([^,\n]+)|commune de ([^,\n]+)/i);
    const mayorMatch = text.match(/maire[:\s]+([^,\n]+)|([^,\n]+)\s+maire/i);
    const phoneMatch = text.match(/(?:tél|tel|phone)[:\s]*([0-9\s\.\-\(\)]+)/i);
    const addressMatch = text.match(/(?:adresse|address)[:\s]*([^,\n]+(?:,\s*[^,\n]+)*)/i);
    
    if (cityMatch || mayorMatch || phoneMatch || addressMatch) {
      const city = cityMatch ? (cityMatch[1] || cityMatch[2] || cityMatch[3]).trim() : '';
      const mayor = mayorMatch ? (mayorMatch[1] || mayorMatch[2]).trim() : '';
      const phone = phoneMatch ? phoneMatch[1].replace(/[^\d]/g, '').substring(0, 10) : '';
      const address = addressMatch ? addressMatch[1].trim() : '';
      
      if (city || mayor || phone || address) {
        mairieData.push({
          city: city || 'Ville inconnue',
          mayor: mayor || 'Maire',
          phone: phone,
          address: address,
          source: location.href
        });
      }
    }
  });
  
  return mairieData;
};

const pageSource = document.documentElement.innerText || document.body.innerText || '';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if(msg.action !== 'scrape') return;

  const mode = msg.mode || 'mairie';
  const emails = new Set(extractEmails(pageSource));
  const phones = new Set(extractPhones(pageSource));
  const mairieInfo = extractMairieInfo(document);

  const rows = [];
  const MAX_RECIPIENTS = 100000;

  if(mode === 'mairie'){
    mairieInfo.forEach(info => {
      const relatedEmails = Array.from(emails).filter(email => {
        const emailDomain = email.split('@')[1] || '';
        return /mairie|ville|commune|gouv\.fr/i.test(emailDomain) || 
               /mairie|ville|commune/i.test(email) ||
               /contact|accueil|info/i.test(email);
      });
      relatedEmails.forEach(email => {
        rows.push({ 
          email, 
          phone: info.phone, 
          address: info.address, 
          nom: `Monsieur le Maire de ${info.city}`,
          city: info.city,
          mayor: info.mayor,
          source: location.href 
        });
      });
      if (relatedEmails.length === 0) {
        rows.push({
          email: `contact@${info.city.toLowerCase().replace(/\s+/g, '-')}.fr`,
          phone: info.phone,
          address: info.address,
          nom: `Monsieur le Maire de ${info.city}`,
          city: info.city,
          mayor: info.mayor,
          source: location.href
        });
      }
    });
  }else{
    const allowedList = (msg.domains && msg.domains.length) ? msg.domains : ['.gouv.fr', '.justice.fr'];
    const allowed = allowedList.map(d => d.trim()).filter(Boolean);
    emails.forEach(email => {
      if(allowed.some(d => email.endsWith(d))) {
        rows.push({ email, phone: '', address: '', source: location.href });
      }
    });
  }

  const filename = mode + '_' + (new Date()).toISOString().replace(/[:.]/g,'-') + '.csv';
  const originalCount = rows.length;
  let truncated = false;
  let dataToSend = rows;
  if (originalCount > MAX_RECIPIENTS) {
    truncated = true;
    dataToSend = rows.slice(0, MAX_RECIPIENTS);
  }

  // Envoi automatique à l'application
  if (dataToSend.length > 0) {
    fetch('http://localhost:3001/api/pending-list', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': 'HYPEREMAIL123'
      },
      body: JSON.stringify({
        mode: mode,
        name: 'Scraping ' + new Date().toLocaleString(),
        rows: dataToSend
      })
    }).then(r => r.json()).then(resp => {
      // Optionnel : afficher le résultat ou log
      console.log('Envoi automatique terminé', resp);
    }).catch(err => {
      console.error('Erreur lors de l’envoi automatique', err);
    });
  }

  sendResponse({ data: dataToSend, filename, originalCount, truncated });
});

// If run without message, optionally start immediately (for testing)
(function auto(){
  // no-op
})();
