#!/bin/bash

# Script de inicio rápido para MercadoLibre API Proxy

echo "🚀 Iniciando MercadoLibre API Proxy..."
echo ""

# Verificar si Redis está corriendo
echo "📡 Verificando Redis..."
if redis-cli ping &> /dev/null; then
    echo "✅ Redis está corriendo"
else
    echo "❌ Redis no está corriendo"
    echo ""
    echo "Por favor inicia Redis con uno de estos comandos:"
    echo "  - Docker: docker run -d -p 6379:6379 redis:alpine"
    echo "  - macOS: brew services start redis"
    echo "  - Linux: sudo systemctl start redis"
    echo ""
    read -p "¿Deseas continuar de todos modos? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

echo ""
echo "📦 Instalando dependencias (si es necesario)..."
yarn install --silent

echo ""
echo "🔨 Compilando proyecto..."
yarn run build

echo ""
echo "🎯 Iniciando servidor..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📚 Swagger UI: http://localhost:8080/api/docs"
echo "🔌 API Proxy: http://localhost:8080"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

yarn run start:prod
