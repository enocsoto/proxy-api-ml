# 🧪 Guía de Testing - MercadoLibre API Proxy

## Prerrequisitos

Asegúrate de que el servidor esté corriendo:
```bash
yarn run start:dev
# o
./start.sh
```

---

## 1️⃣ Tests Básicos de Proxy

### Test 1: GET - Información de sitio
```bash
curl -s http://localhost:8080/sites/MLA | jq
```

**Resultado esperado:**
- Status: 200
- JSON con información del sitio MLA

### Test 2: GET - Categorías
```bash
curl -s http://localhost:8080/categories/MLA1055 | jq
```

**Resultado esperado:**
- Status: 200
- JSON con información de la categoría

### Test 3: GET - Con query parameters
```bash
curl -s "http://localhost:8080/items?ids=MLA123,MLA456" | jq
```

**Resultado esperado:**
- Status: 200
- Array de items

### Test 4: GET - Path inexistente
```bash
curl -i http://localhost:8080/endpoint-no-existe
```

**Resultado esperado:**
- Status: 404 (del API de MercadoLibre)

---

## 2️⃣ Tests de Rate Limiting

### Test 5: Headers de Rate Limit
```bash
curl -i http://localhost:8080/sites/MLA 2>&1 | grep -i "ratelimit"
```

**Resultado esperado:**
```
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1698765492
```

### Test 6: Límite de IP (1000 req/min)
```bash
# Script para hacer 1005 requests rápidas
for i in {1..1005}; do
  status=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/sites/MLA)
  remaining=$(curl -s -I http://localhost:8080/sites/MLA 2>&1 | grep -i "X-RateLimit-Remaining" | cut -d' ' -f2)
  
  if [ "$status" == "429" ]; then
    echo "Request $i: ❌ 429 Too Many Requests (Remaining: $remaining)"
  else
    echo "Request $i: ✅ $status (Remaining: $remaining)"
  fi
  
  # Muy corta pausa para no bloquear la terminal
  sleep 0.01
done
```

**Resultado esperado:**
- Primeras ~1000 requests: 200 OK
- Requests 1001+: 429 Too Many Requests
- Header `Retry-After` presente en 429

### Test 7: Límite combinado /items/* (10 req/min por IP)
```bash
echo "Testing /items/* rate limit (10 req/min per IP)..."
echo ""

for i in {1..12}; do
  response=$(curl -i -s http://localhost:8080/items/MLA123456)
  status=$(echo "$response" | grep "HTTP" | awk '{print $2}')
  remaining=$(echo "$response" | grep "X-RateLimit-Remaining" | cut -d' ' -f2 | tr -d '\r')
  retry=$(echo "$response" | grep "Retry-After" | cut -d' ' -f2 | tr -d '\r')
  
  if [ "$status" == "429" ]; then
    echo "Request $i: ❌ 429 - Retry after $retry seconds"
  else
    echo "Request $i: ✅ $status - Remaining: $remaining"
  fi
  
  sleep 0.5
done
```

**Resultado esperado:**
- Primeras 10 requests: 200 OK
- Requests 11-12: 429 Too Many Requests
- Header `Retry-After: 60` en respuestas 429

### Test 8: Límite de /categories/* (10000 req/min global)
```bash
# Este límite es muy alto, solo verificamos que funcione
curl -i http://localhost:8080/categories/MLA1055 2>&1 | grep -E "HTTP|RateLimit"
```

**Resultado esperado:**
- Status: 200
- Headers de rate limiting presentes

---

## 3️⃣ Tests de Manejo de Errores

### Test 9: Timeout
```bash
# Este test requiere configurar un timeout muy bajo en .env
# TARGET_API_TIMEOUT=1

# Luego hacer una request a un endpoint lento
curl -i http://localhost:8080/items/MLA123456789
```

**Resultado esperado (si timeout ocurre):**
- Status: 504 Gateway Timeout
- JSON con error descriptivo

### Test 10: Headers problemáticos
```bash
curl -i -H "Host: malicious.com" http://localhost:8080/sites/MLA
```

**Resultado esperado:**
- Status: 200
- Request funciona (header Host fue limpiado)

---

## 4️⃣ Tests de Swagger

### Test 11: Acceder a documentación
```bash
curl -s http://localhost:8080/api/docs | grep "swagger-ui"
```

**Resultado esperado:**
- HTML de Swagger UI

### Test 12: OpenAPI JSON
```bash
curl -s http://localhost:8080/api/docs-json | jq .info
```

**Resultado esperado:**
```json
{
  "title": "MercadoLibre API Proxy",
  "description": "...",
  "version": "1.0"
}
```

---

## 5️⃣ Tests de Múltiples IPs

### Test 13: Rate limiting por IP diferente
```bash
# Simular requests desde diferentes IPs usando X-Forwarded-For
for ip in "1.1.1.1" "2.2.2.2" "3.3.3.3"; do
  echo "Testing from IP: $ip"
  curl -s -H "X-Forwarded-For: $ip" -I http://localhost:8080/sites/MLA | grep -i "ratelimit"
  echo ""
done
```

**Resultado esperado:**
- Cada IP tiene su propio contador
- Remaining debería ser ~999 para cada nueva IP

---

## 6️⃣ Test de Reseteo

### Test 14: Verificar que límites se resetean
```bash
echo "Making requests to hit limit..."
for i in {1..11}; do
  curl -s http://localhost:8080/items/MLA123 > /dev/null
done

echo "Limite alcanzado, esperando 60 segundos..."
sleep 60

echo "Intentando nueva request después del reset..."
curl -i http://localhost:8080/items/MLA123 2>&1 | grep "HTTP"
```

**Resultado esperado:**
- Después de 60s, debería permitir requests nuevamente
- Status: 200

---

## 7️⃣ Tests de Performance

### Test 15: Latencia del proxy
```bash
echo "Midiendo latencia..."
for i in {1..10}; do
  time curl -s http://localhost:8080/sites/MLA > /dev/null
done
```

**Resultado esperado:**
- Latencia similar a llamar directamente la API de MercadoLibre
- Overhead del proxy < 50ms

### Test 16: Throughput
```bash
# Usando ab (Apache Bench)
ab -n 100 -c 10 http://localhost:8080/sites/MLA
```

**Resultado esperado:**
- Requests per second > 100
- No errores de conexión

---

## 8️⃣ Tests de Redis

### Test 17: Verificar conexión a Redis
```bash
redis-cli ping
```

**Resultado esperado:**
```
PONG
```

### Test 18: Ver keys de rate limiting
```bash
# Ver todas las keys de rate limiting
redis-cli KEYS "rl:*"

# Ver detalle de una key específica
redis-cli GET "rl:ip:127.0.0.1"
```

**Resultado esperado:**
- Keys con formato `rl:ip:`, `rl:categories:`, `rl:items:`
- Valores numéricos (remaining points)

### Test 19: Limpiar rate limits manualmente
```bash
# Limpiar todos los límites
redis-cli FLUSHDB

# Verificar que se puede hacer request de nuevo
curl -i http://localhost:8080/items/MLA123
```

**Resultado esperado:**
- Status: 200
- Remaining: valor máximo configurado

---

## 📊 Checklist de Testing Completo

- [ ] ✅ Proxy funciona con GET
- [ ] ✅ Query parameters se reenvían correctamente
- [ ] ✅ Headers se copian correctamente
- [ ] ✅ Status codes son idénticos al target
- [ ] ✅ Rate limit por IP funciona
- [ ] ✅ Rate limit por path funciona
- [ ] ✅ Rate limit combinado funciona
- [ ] ✅ Headers X-RateLimit-* presentes
- [ ] ✅ Respuesta 429 correcta con Retry-After
- [ ] ✅ Límites se resetean después del tiempo
- [ ] ✅ Swagger UI accesible
- [ ] ✅ Redis está conectado
- [ ] ✅ Manejo de errores 502/504
- [ ] ✅ Headers problemáticos limpiados
- [ ] ✅ Múltiples IPs tienen límites independientes

---

## 🐛 Troubleshooting

### Problema: "Connection refused" al hacer requests
**Solución:**
```bash
# Verificar que el servidor esté corriendo
lsof -i :8080

# Iniciar servidor
yarn run start:dev
```

### Problema: Rate limiting no funciona
**Solución:**
```bash
# Verificar Redis
redis-cli ping

# Ver logs del servidor
# Buscar línea: "✅ Connected to Redis"
```

### Problema: Todos los requests dan 429
**Solución:**
```bash
# Limpiar Redis
redis-cli FLUSHDB

# O reiniciar Redis
redis-cli SHUTDOWN
redis-server &
```

---

**Tip:** Usa `jq` para formatear respuestas JSON:
```bash
brew install jq
curl -s http://localhost:8080/sites/MLA | jq
```
