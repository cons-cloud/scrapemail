// Content script: extract emails, phones, addresses from DOM

const extractEmails = (text) => {
  const re = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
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

// Fonction pour extraire les liens pertinents de la page
const extractRelevantLinks = (mode) => {
  const links = Array.from(document.querySelectorAll('a[href]'));
  const currentDomain = new URL(location.href).hostname;
  
  return links
    .map(a => {
      try {
        const href = a.href;
        const url = new URL(href);
        
        // Filtrer selon le mode
        if (mode === 'mairie') {
          // Liens vers des pages de mairies
          const text = (a.innerText || a.textContent || '').toLowerCase();
          const hrefLower = href.toLowerCase();
          
          if (
            hrefLower.includes('mairie') ||
            hrefLower.includes('maire') ||
            hrefLower.includes('commune') ||
            hrefLower.includes('ville') ||
            text.includes('mairie') ||
            text.includes('maire') ||
            text.includes('commune')
          ) {
            return href;
          }
        } else {
          // Pour les autres modes, prendre les liens du même domaine
          if (url.hostname === currentDomain || url.hostname.endsWith('.' + currentDomain)) {
            return href;
          }
        }
        return null;
      } catch (e) {
        return null;
      }
    })
    .filter(Boolean)
    .filter((href, index, self) => self.indexOf(href) === index) // Dédupliquer
    .slice(0, 20); // Limiter à 20 liens pour éviter trop de requêtes
};

// Fonction pour scraper une page distante via fetch
const scrapeRemotePage = async (url) => {
  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit'
    });
    
    if (!response.ok) return { emails: [], phones: [] };
    
    const html = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const text = doc.body.innerText || doc.body.textContent || '';
    
    return {
      emails: extractEmails(text),
      phones: extractPhones(text),
      mairieInfo: extractMairieInfo(doc)
    };
  } catch (e) {
    console.warn('Erreur scraping page:', url, e.message);
    return { emails: [], phones: [], mairieInfo: [] };
  }
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if(msg.action !== 'scrape') return;

  const mode = msg.mode || 'mairie';
  const deepScrape = msg.deepScrape || false; // Nouveau param\u00e8tre pour le scraping r\u00e9cursif
  
  // Fonction asynchrone pour g\u00e9rer le scraping r\u00e9cursif
  (async () => {
    const emails = new Set(extractEmails(pageSource));
    const phones = new Set(extractPhones(pageSource));
    const mairieInfo = extractMairieInfo(document);

    // Si le scraping profond est activ\u00e9, scraper aussi les liens
    if (deepScrape) {
      chrome.runtime.sendMessage({
        action: 'updateStatus',
        status: `\ud83d\udd0d Recherche de liens pertinents...`
      });
      
      const links = extractRelevantLinks(mode);
      console.log(`Trouv\u00e9 ${links.length} liens \u00e0 scraper`);
      
      chrome.runtime.sendMessage({
        action: 'updateStatus',
        status: `\ud83d\udd0d Scraping de ${links.length} pages li\u00e9es...`
      });
      
      let scrapedCount = 0;
      for (const link of links) {
        scrapedCount++;
        chrome.runtime.sendMessage({
          action: 'updateStatus',
          status: `\ud83d\udd0d Scraping ${scrapedCount}/${links.length}: ${new URL(link).hostname}...`
        });
        
        const remoteData = await scrapeRemotePage(link);
        
        // Ajouter les emails trouv\u00e9s
        remoteData.emails.forEach(email => emails.add(email));
        remoteData.phones.forEach(phone => phones.add(phone));
        if (remoteData.mairieInfo) {
          mairieInfo.push(...remoteData.mairieInfo);
        }
        
        // Petit d\u00e9lai pour \u00e9viter de surcharger
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      chrome.runtime.sendMessage({
        action: 'updateStatus',
        status: `\u2705 Scraping termin\u00e9: ${emails.size} emails trouv\u00e9s`
      });
    }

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
    chrome.runtime.sendMessage({
      action: 'updateStatus',
      status: `⏳ Envoi de ${dataToSend.length} emails au serveur...`
    });

    // Récupérer l'URL du serveur depuis le stockage
    chrome.storage.local.get(['serverPreference'], function(result) {
      const serverUrl = result.serverPreference === 'railway' 
        ? 'https://emailhyper-production.up.railway.app' 
        : 'http://localhost:3001';
      
      fetch(`${serverUrl}/api/pending-list`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'HYPEREMAIL123'
        },
        body: JSON.stringify({
          mode: mode,
          name: `Scraping ${mode} ${new Date().toLocaleString()}`,
          rows: dataToSend
        })
      })
    .then(r => r.json())
    .then(resp => {
      if (resp.success) {
        chrome.runtime.sendMessage({
          action: 'updateStatus',
          status: `✅ ${dataToSend.length} emails envoyés avec succès au serveur`
        });
      } else {
        throw new Error(resp.error || 'Erreur inconnue');
      }
    })
    .catch(err => {
      chrome.runtime.sendMessage({
        action: 'updateStatus',
        status: `❌ Erreur: ${err.message}`
      });
      console.error('Erreur lors de l\'envoi automatique:', err);
    });
    });
  }

    sendResponse({ data: dataToSend, filename, originalCount, truncated });
  })(); // Fermeture de la fonction async
  
  return true; // Indique que sendResponse sera appelé de manière asynchrone
});

// If run without message, optionally start immediately (for testing)
(function auto(){
  // no-op
})();
