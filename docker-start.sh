#!/bin/bash

# 🐳 Script para levantar el proxy con Docker de forma simple

set -e

echo "🐳 MercadoLibre API Proxy - Docker Setup"
echo "========================================"
echo ""

# Navegar al directorio correcto
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo "📂 Working directory: $(pwd)"
echo ""

# Verificar que Docker esté corriendo
if ! docker info > /dev/null 2>&1; then
    echo "❌ Error: Docker no está corriendo"
    echo "   Por favor inicia Docker Desktop"
    exit 1
fi

echo "✅ Docker está corriendo"
echo ""

# Limpiar contenedores antiguos
echo "🧹 Limpiando contenedores antiguos..."
docker rm -f meli-proxy-app meli-proxy-redis 2>/dev/null || true
echo ""

# Levantar servicios
echo "🚀 Levantando servicios..."
docker-compose up -d --build

echo ""
echo "⏳ Esperando que los servicios estén saludables..."
sleep 5

# Verificar estado
echo ""
echo "📊 Estado de los servicios:"
docker-compose ps

echo ""
echo "✅ ¡Servicios levantados!"
echo ""
echo "📋 URLs disponibles:"
echo "   🌐 API Proxy:  http://localhost:8080"
echo "   📚 Swagger:    http://localhost:8080/api/docs"
echo "   📊 Stats:      http://localhost:8080/stats"
echo ""
echo "🧪 Prueba rápida:"
echo "   curl http://localhost:8080/sites/MLA"
echo ""
echo "📜 Ver logs:"
echo "   docker-compose logs -f"
echo ""
echo "🛑 Detener:"
echo "   docker-compose down"
echo ""
