#!/bin/bash

echo "🧪 Test de connexion au serveur HyperEmail"
echo ""

# Tester la connexion au serveur local
echo "📡 Test de http://localhost:3001/api/health ..."
response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/api/health 2>/dev/null)

if [ "$response" = "200" ]; then
    echo "✅ Serveur LOCAL accessible (port 3001)"
    echo ""
    echo "Détails:"
    curl -s http://localhost:3001/api/health | python3 -m json.tool 2>/dev/null || curl -s http://localhost:3001/api/health
    echo ""
elif [ "$response" = "000" ]; then
    echo "❌ Serveur LOCAL non accessible"
    echo ""
    echo "Le serveur n'est probablement pas démarré."
    echo "Démarrez-le avec: npm start"
    echo ""
else
    echo "⚠️  Réponse inattendue: HTTP $response"
    echo ""
fi

# Tester la connexion au serveur Railway
echo "📡 Test de https://emailhyper-production.up.railway.app/api/health ..."
response_railway=$(curl -s -o /dev/null -w "%{http_code}" https://emailhyper-production.up.railway.app/api/health 2>/dev/null)

if [ "$response_railway" = "200" ]; then
    echo "✅ Serveur RAILWAY accessible"
    echo ""
elif [ "$response_railway" = "000" ]; then
    echo "❌ Serveur RAILWAY non accessible (pas de connexion internet ?)"
    echo ""
else
    echo "⚠️  Serveur RAILWAY: HTTP $response_railway"
    echo ""
fi

echo "═══════════════════════════════════════════"
echo ""

if [ "$response" = "200" ]; then
    echo "✅ Vous pouvez utiliser l'extension avec le serveur LOCAL"
    echo ""
    echo "Configuration de l'extension:"
    echo "  - Sélectionnez 'Local' dans le menu déroulant"
    echo "  - Vérifiez que 'Connecté' s'affiche en vert"
    echo ""
elif [ "$response_railway" = "200" ]; then
    echo "⚠️  Seul le serveur RAILWAY est accessible"
    echo ""
    echo "Configuration de l'extension:"
    echo "  - Sélectionnez 'Railway' dans le menu déroulant"
    echo ""
    echo "Pour utiliser le serveur local:"
    echo "  npm start"
    echo ""
else
    echo "❌ Aucun serveur accessible"
    echo ""
    echo "Pour démarrer le serveur local:"
    echo "  npm start"
    echo ""
fi
