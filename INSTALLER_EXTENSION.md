# 🔌 Installer l'Extension Chrome v1.7

## 📦 Extension Mise à Jour

**Version:** 1.7  
**Fichier:** `hyperemail-extension.zip` (22 KB)  
**Nouveautés:**
- ✅ Scraping profond (20 pages liées)
- ✅ Checkbox pour activer/désactiver
- ✅ Statistiques en temps réel
- ✅ Support Railway amélioré
- ✅ Corrections bugs

## 🚀 Installation (2 Minutes)

### Méthode 1: Depuis le Dossier (Recommandé)

#### Étape 1: Ouvrir Chrome Extensions
```
1. Ouvrez Chrome
2. Allez sur: chrome://extensions/
3. Activez "Mode développeur" (en haut à droite)
```

#### Étape 2: Charger l'Extension
```
1. Cliquez sur "Charger l'extension non empaquetée"
2. Sélectionnez le dossier:
   /Users/jamilaaitbouchnani/Downloads/HyperEmail-main/extension
3. Cliquez "Sélectionner"
```

#### Étape 3: Vérification
```
✅ L'extension "HyperEmail Scraper v1.7" apparaît
✅ Icône visible dans la barre Chrome
✅ Cliquez sur l'icône pour ouvrir
```

### Méthode 2: Depuis le ZIP

#### Étape 1: Extraire le ZIP
```bash
# Allez dans le dossier
cd /Users/jamilaaitbouchnani/Downloads/HyperEmail-main

# Créez un dossier temporaire
mkdir -p temp-extension

# Extrayez le ZIP
unzip hyperemail-extension.zip -d temp-extension
```

#### Étape 2: Charger dans Chrome
```
1. Chrome → chrome://extensions/
2. Activez "Mode développeur"
3. Cliquez "Charger l'extension non empaquetée"
4. Sélectionnez: temp-extension
```

## ✅ Vérification

### Test 1: Extension Visible
```
✅ Icône dans la barre Chrome
✅ Clic sur l'icône ouvre le popup
✅ Version 1.7 affichée
```

### Test 2: Connexion Serveur
```
1. Ouvrez l'extension
2. Sélectionnez "Local" ou "Railway"
3. Vérifiez "Connecté" en vert ✅
```

### Test 3: Scraping Profond
```
1. Allez sur un annuaire
2. Ouvrez l'extension
3. Vérifiez la présence de:
   ✅ Checkbox "🔍 Scraping Profond"
   ✅ Description du scraping profond
```

## 🆕 Nouvelles Fonctionnalités v1.7

### 1. Scraping Profond
```
✅ Checkbox pour activer/désactiver
✅ Scrape jusqu'à 20 pages liées
✅ Détection intelligente des liens
✅ Statistiques en temps réel
```

### 2. Interface Améliorée
```
✅ Sélection serveur (Local/Railway)
✅ Statut de connexion visible
✅ Messages de progression détaillés
✅ Design moderne
```

### 3. Corrections
```
✅ Port correct (3001)
✅ Communication serveur fixée
✅ Envoi automatique fonctionnel
✅ Gestion d'erreurs améliorée
```

## 🔧 Configuration

### Sélectionner le Serveur

**Local (Développement):**
```
1. Ouvrez l'extension
2. Menu déroulant → "Local (localhost:3001)"
3. Vérifiez "Connecté" ✅
```

**Railway (Production):**
```
1. Ouvrez l'extension
2. Menu déroulant → "En ligne (Railway)"
3. Vérifiez "Connecté" ✅
```

### Activer le Scraping Profond

```
1. Ouvrez l'extension
2. Cochez "🔍 Scraping Profond"
3. Cliquez "Scraper Mairie"
4. L'extension scrape automatiquement les pages liées
```

## 📊 Utilisation

### Scraping Normal (Sans Scraping Profond)

```
1. Allez sur une page (ex: page d'une mairie)
2. Ouvrez l'extension
3. Décochez "Scraping Profond"
4. Cliquez "Scraper Mairie"

Résultat:
✅ Scrape uniquement la page actuelle
✅ 5-10 emails trouvés
✅ Temps: ~2 secondes
```

### Scraping Profond (Avec Scraping Profond)

```
1. Allez sur un annuaire (ex: liste de mairies)
2. Ouvrez l'extension
3. Cochez "🔍 Scraping Profond"
4. Cliquez "Scraper Mairie"

Résultat:
✅ Scrape la page + 20 pages liées
✅ 50-100+ emails trouvés
✅ Temps: ~10-15 secondes
✅ Statistiques en temps réel
```

## 🎯 Exemple Complet

### Scénario: Scraper toutes les mairies d'un département

```
1. Allez sur: annuaire-mairies.fr/departement-69.html
2. Ouvrez l'extension HyperEmail
3. Sélectionnez "Local" ou "Railway"
4. Vérifiez "Connecté" ✅
5. Cochez "🔍 Scraping Profond"
6. Cliquez "Scraper Mairie"

Progression:
🔍 Recherche de liens pertinents...
🔍 Scraping de 15 pages liées...
🔍 Scraping 1/15: mairie-lyon.fr...
🔍 Scraping 2/15: mairie-villeurbanne.fr...
...
✅ Scraping terminé: 87 emails trouvés
⏳ Envoi de 87 emails au serveur...
✅ 87 emails envoyés avec succès

Résultat:
✅ 87 emails collectés
✅ Sauvegardés dans la base de données
✅ Envoyés automatiquement
✅ Copie dans Gmail "Envoyés"
```

## 🔄 Mise à Jour de l'Extension

### Si Vous Avez Déjà l'Extension Installée

```
1. Chrome → chrome://extensions/
2. Trouvez "HyperEmail Scraper"
3. Cliquez sur 🔄 "Recharger"
4. L'extension est mise à jour vers v1.7 ✅
```

### Si Vous Installez pour la Première Fois

Suivez la **Méthode 1** ci-dessus.

## 🐛 Dépannage

### L'extension ne s'affiche pas

**Solution:**
```
1. Vérifiez que "Mode développeur" est activé
2. Rechargez la page chrome://extensions/
3. Vérifiez que le dossier "extension" existe
```

### "Connecté" ne s'affiche pas en vert

**Solution:**
```
1. Vérifiez que le serveur est démarré (npm start)
2. Testez: curl http://localhost:3001/api/health
3. Vérifiez l'URL dans le menu déroulant
```

### La checkbox "Scraping Profond" n'apparaît pas

**Solution:**
```
1. Rechargez l'extension (🔄 dans chrome://extensions/)
2. Fermez et rouvrez le popup
3. Vérifiez que c'est bien la version 1.7
```

### Les emails ne sont pas envoyés

**Solution:**
```
1. Vérifiez que le serveur est connecté
2. Vérifiez Gmail configuré (.env)
3. Consultez les logs du serveur
4. Lisez: CORRECTION_ENVOI_EMAILS.md
```

## 📦 Contenu de l'Extension

```
extension/
├── manifest.json        (Configuration v1.7)
├── popup.html          (Interface avec scraping profond)
├── popup.js            (Logique + sélection serveur)
├── popup.css           (Styles)
├── contentScript.js    (Scraping + scraping profond)
├── icon16.png          (Icône 16x16)
├── icon128.png         (Icône 128x128)
└── icon128.svg         (Icône vectorielle)
```

## 🎉 Fonctionnalités Complètes

### Scraping
- ✅ Emails, téléphones, adresses
- ✅ Informations mairies (nom, maire, contact)
- ✅ Scraping profond (20 pages liées)
- ✅ Détection intelligente des liens
- ✅ Filtrage par domaine
- ✅ Dédoublonnage automatique

### Interface
- ✅ Sélection serveur (Local/Railway)
- ✅ Checkbox scraping profond
- ✅ Statistiques en temps réel
- ✅ Messages de progression
- ✅ Indicateur de connexion
- ✅ Design moderne

### Communication
- ✅ Envoi automatique au serveur
- ✅ Support local (localhost:3001)
- ✅ Support Railway (production)
- ✅ Gestion d'erreurs
- ✅ Logs détaillés

## 📚 Documentation

- **SCRAPING_PROFOND.md** - Guide scraping profond
- **COMMENCER_ICI.md** - Guide de démarrage
- **GUIDE_RAPIDE.md** - Configuration rapide

## 🎯 Résumé

### Extension v1.7
```
✅ ZIP créé: hyperemail-extension.zip (22 KB)
✅ Version: 1.7
✅ Scraping profond: Activé
✅ Support Railway: Amélioré
✅ Bugs corrigés: Tous
✅ Documentation: Complète
```

### Installation
```
1. chrome://extensions/
2. Mode développeur ON
3. Charger extension non empaquetée
4. Sélectionner: extension/
5. C'est installé ! ✅
```

### Utilisation
```
1. Ouvrir l'extension
2. Sélectionner serveur (Local/Railway)
3. Cocher "Scraping Profond" (optionnel)
4. Cliquer "Scraper Mairie"
5. Emails scrapés et envoyés ! 🎉
```

---

**Version:** 1.7  
**Fichier:** hyperemail-extension.zip (22 KB)  
**Statut:** ✅ PRÊT À INSTALLER  
**Action:** Installez maintenant ! 🚀
