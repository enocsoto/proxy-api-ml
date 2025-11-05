# 🧪 Guía de Testing - MercadoLibre API Proxy

Guía completa de tests reales para validar el proxy, rate limiting y estadísticas.

## 📋 Prerrequisitos

### 1. Instalar dependencias
```bash
yarn install
```

### 2. Iniciar Redis
```bash
# Opción 1: Local con Homebrew (macOS)
brew services start redis

# Opción 2: Con Docker
docker run -d -p 6379:6379 --name redis redis:7-alpine

# Opción 3: Verificar que está corriendo
redis-cli ping  # Debería responder PONG
```

### 3. Iniciar el servidor
```bash
yarn run start:dev
# ✅ Verás: "🚀 Application is running on: http://localhost:8080"
```

---

## ✅ Test 1: Proxy Funciona - Health Check

### Descripción
Verifica que el servidor está corriendo y responde.

### Comando
```bash
curl http://localhost:8080/
```

### Resultado esperado
```
✅ Status: 200
✅ Body: "Hello World!"
```

---

## ✅ Test 2: Proxy GET - Sitios

### Descripción
Reenvía GET request a `/sites/MLA` de MercadoLibre.

### Comando
```bash
curl -s http://localhost:8080/sites/MLA | jq '.id, .name'
```

### Resultado esperado
```json
"MLA"
"Argentina"
```

### ¿Qué verifica?
- ✅ Proxy transparente funciona
- ✅ Headers se reenvían correctamente
- ✅ Response viene de MercadoLibre API

---

## ✅ Test 3: Proxy GET - Categorías

### Descripción
Obtiene información de una categoría específica.

### Comando
```bash
curl -s http://localhost:8080/categories/MLA1051 | jq '.id, .name'
```

### Resultado esperado
```json
"MLA1051"
"Celulares y Teléfonos"
```

### ¿Qué verifica?
- ✅ Parámetros de path se reenvían correctamente
- ✅ Response es válido para different endpoints

---

## ✅ Test 4: Proxy GET - Query Parameters

### Descripción
Envía query parameters y verifica que se reenvían.

### Comando
```bash
curl -s "http://localhost:8080/sites/MLA/search?q=samsung&limit=2" | jq '.paging.limit'
```

### Resultado esperado
```
2
```

### ¿Qué verifica?
- ✅ Query parameters (`?q=`, `limit=`) se reenvían correctamente
- ✅ API de MercadoLibre procesa los parámetros

---

## ✅ Test 5: Rate Limit Headers

### Descripción
Verifica que los headers de rate limit están presentes.

### Comando
```bash
curl -i http://localhost:8080/sites/MLA 2>&1 | grep -E "X-RateLimit|Retry-After"
```

### Resultado esperado
```
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1730718000
```

### ¿Qué verifica?
- ✅ Guard de rate limit se ejecuta
- ✅ Headers informativos se agregan a la respuesta
- ✅ Contador de requests funciona

---

## ✅ Test 6: Rate Limit por IP (1000/min)

### Descripción
Verifica que el límite por IP de 1000 requests/min funciona correctamente.

### Comando
```bash
# Hacer 2 requests a /sites/MLA (límite: 1000/min por IP)
curl -s http://localhost:8080/sites/MLA > /dev/null
echo "Request 1: OK"

curl -i http://localhost:8080/sites/MLA 2>&1 | grep "X-RateLimit-Remaining"
```

### Resultado esperado
```
X-RateLimit-Remaining: 998
```

### ¿Qué verifica?
- ✅ Cada request decrementa el contador
- ✅ El límite por IP se está aplicando
- ✅ Redis está registrando las requests

---

## ✅ Test 7: Rate Limit /items/* (10/min por IP) - ESTRICTO

### Descripción
Verifica el límite más estricto: solo 10 requests/min a `/items/*` por IP.

### Comando
```bash
echo "🔴 Probando límite /items/* (10 req/min por IP)..."
echo ""

for i in {1..12}; do
  response=$(curl -i -s http://localhost:8080/items/MLA810645375 2>&1)
  status=$(echo "$response" | grep "HTTP" | awk '{print $2}' | tail -1)
  retry=$(echo "$response" | grep "Retry-After" | awk '{print $2}' | tr -d '\r')
  
  if [ "$status" = "429" ]; then
    echo "Request $i: ❌ 429 - Esperar $retry segundos"
  else
    echo "Request $i: ✅ $status"
  fi
  
  sleep 0.1
done
```

### Resultado esperado
```
Request 1: ✅ 200
Request 2: ✅ 200
...
Request 10: ✅ 200
Request 11: ❌ 429 - Esperar 60 segundos
Request 12: ❌ 429 - Esperar 60 segundos
```

### ¿Qué verifica?
- ✅ Primeras 10 requests pasan
- ✅ Requests 11+ retornan 429 Too Many Requests
- ✅ Header `Retry-After` indica cuándo reintentar
- ✅ La regla `/items/*` se aplica correctamente

---

## ✅ Test 8: Rate Limit /categories/* (10,000/min global)

### Descripción
Verifica el límite global para `/categories/*`: 10,000 requests/min para todas las IPs.

### Comando
```bash
echo "🔵 Probando límite /categories/* (10000 req/min global)..."
echo ""

# Hacer 5 requests (debería funcionar, límite es muy alto)
for i in {1..5}; do
  status=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/categories/MLA1051)
  echo "Request $i: ✅ $status"
  sleep 0.1
done
```

### Resultado esperado
```
Request 1: ✅ 200
Request 2: ✅ 200
Request 3: ✅ 200
Request 4: ✅ 200
Request 5: ✅ 200
```

### ¿Qué verifica?
- ✅ Límite por categoría es global (no por IP)
- ✅ Límite muy alto permite muchas requests
- ✅ Diferentes IPs comparten el contador

---

## ✅ Test 9: Respuesta 429 Correcta

### Descripción
Verifica que el formato de la respuesta 429 es correcto.

### Comando
```bash
# Hacer 11 requests para llegar al límite
for i in {1..11}; do
  curl -s http://localhost:8080/items/MLA123456 > /dev/null
done

# La 11ª fallará con 429
curl -s http://localhost:8080/items/MLA123456
```

### Resultado esperado
```json
{
  "statusCode": 429,
  "error": "Too Many Requests",
  "message": "Rate limit exceeded for IP...",
  "retryAfter": 60
}
```

### ¿Qué verifica?
- ✅ Respuesta 429 tiene estructura correcta
- ✅ Campo `retryAfter` indica segundos de espera
- ✅ Mensaje es descriptivo

---

## ✅ Test 10: Estadísticas - Contador Total

### Descripción
Verifica que `/stats` cuenta todas las requests.

### Comando
```bash
# Ver estadísticas actuales
curl -s http://localhost:8080/stats | jq '.totalRequests'
```

### Resultado esperado
```
42  (o algún número > 0)
```

### ¿Qué verifica?
- ✅ Endpoint `/stats` funciona
- ✅ Contador `totalRequests` está incrementando
- ✅ Interceptor de stats se ejecuta

---

## ✅ Test 11: Estadísticas - Paths Principales

### Descripción
Verifica que `/stats` muestra los paths más solicitados.

### Comando
```bash
# Hacer varias requests a diferentes endpoints
curl -s http://localhost:8080/sites/MLA > /dev/null
curl -s http://localhost:8080/sites/MLA > /dev/null
curl -s http://localhost:8080/categories/MLA1051 > /dev/null

# Ver stats
curl -s http://localhost:8080/stats | jq '.topPaths'
```

### Resultado esperado
```json
[
  { "path": "/sites/MLA", "count": 2 },
  { "path": "/categories/MLA1051", "count": 1 }
]
```

### ¿Qué verifica?
- ✅ Paths se registran en stats
- ✅ Contador de paths es acumulativo
- ✅ Top paths está ordenado por count

---

## ✅ Test 12: Estadísticas - IPs Principales

### Descripción
Verifica que `/stats` muestra las IPs más activas.

### Comando
```bash
curl -s http://localhost:8080/stats | jq '.topIps'
```

### Resultado esperado
```json
[
  { "ip": "127.0.0.1", "count": 42 }
]
```

### ¿Qué verifica?
- ✅ IPs se registran en stats
- ✅ Tu IP local (127.0.0.1) aparece
- ✅ Contador de IPs es acumulativo

---

## ✅ Test 13: Estadísticas - Requests Limitadas

### Descripción
Verifica que `/stats` cuenta requests bloqueadas por rate limit.

### Comando
```bash
# Hacer varias requests para activar rate limit
for i in {1..12}; do
  curl -s http://localhost:8080/items/MLA789 > /dev/null 2>&1
done

# Ver estadísticas
curl -s http://localhost:8080/stats | jq '.rateLimitedRequests'
```

### Resultado esperado
```
2  (o más, dependiendo de cuántas fueron bloqueadas)
```

### ¿Qué verifica?
- ✅ Requests con 429 se cuentan como "rate limited"
- ✅ Contador es separado del total de requests
- ✅ Stats de rate limiting funciona

---

## ✅ Test 14: Reset de Estadísticas

### Descripción
Verifica que `POST /stats/reset` limpia todas las estadísticas.

### Comando
```bash
# Ver stats actuales
echo "Antes del reset:"
curl -s http://localhost:8080/stats | jq '.totalRequests'

# Resetear stats
curl -X POST http://localhost:8080/stats/reset

# Ver stats después del reset
echo "Después del reset:"
curl -s http://localhost:8080/stats | jq '.totalRequests'
```

### Resultado esperado
```
Antes del reset:
42

Después del reset:
0
```

### ¿Qué verifica?
- ✅ POST `/stats/reset` ejecuta correctamente
- ✅ Retorna 204 No Content
- ✅ Todos los contadores se resetean a 0

---

## ✅ Test 15: Uptime en Estadísticas

### Descripción
Verifica que el uptime se calcula correctamente.

### Comando
```bash
echo "Uptime inicial:"
curl -s http://localhost:8080/stats | jq '.uptime'

sleep 5

echo "Uptime después de 5 segundos:"
curl -s http://localhost:8080/stats | jq '.uptime'
```

### Resultado esperado
```
Uptime inicial:
45

Uptime después de 5 segundos:
50
```

### ¿Qué verifica?
- ✅ Uptime se calcula correctamente
- ✅ Incrementa con el tiempo

---

## ✅ Test 16: Manejo de Errores - 404

### Descripción
Verifica que errores de MercadoLibre se reenvían correctamente.

### Comando
```bash
curl -i http://localhost:8080/items/MLA999999999999 2>&1 | head -20
```

### Resultado esperado
```
HTTP/1.1 404 Not Found
...
```

### ¿Qué verifica?
- ✅ Status codes de MercadoLibre se reenvían transparentemente
- ✅ Errores no son capturados ni modificados

---

## ✅ Test 17: Redis Desconectado - Fail Open

### Descripción
Verifica que el proxy sigue funcionando si Redis se desconecta (fail-open).

### Comando
```bash
# Detener Redis
redis-cli shutdown

# Intentar hacer una request (debería funcionar)
curl -i http://localhost:8080/sites/MLA 2>&1 | grep "HTTP"

# Reiniciar Redis
redis-server &
```

### Resultado esperado
```
HTTP/1.1 200 OK
```

### ¿Qué verifica?
- ✅ Proxy funciona incluso sin Redis
- ✅ Implementa fail-open correctamente
- ⚠️ Nota: Rate limiting no se aplicará sin Redis

---

## 🧪 Script Completo de Testing

```bash
#!/bin/bash

echo "🔧 MercadoLibre API Proxy - Test Suite"
echo "======================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

pass() {
  echo -e "${GREEN}✅ $1${NC}"
}

fail() {
  echo -e "${RED}❌ $1${NC}"
}

# Test 1: Health check
echo "Test 1: Health Check"
status=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/)
if [ "$status" = "200" ]; then
  pass "Health check OK"
else
  fail "Health check failed (status: $status)"
fi
echo ""

# Test 2: Proxy GET
echo "Test 2: Proxy GET /sites/MLA"
status=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/sites/MLA)
if [ "$status" = "200" ]; then
  pass "Proxy GET works"
else
  fail "Proxy GET failed (status: $status)"
fi
echo ""

# Test 3: Rate limit headers
echo "Test 3: Rate Limit Headers"
headers=$(curl -s -i http://localhost:8080/sites/MLA 2>&1 | grep "X-RateLimit-Remaining")
if [ ! -z "$headers" ]; then
  pass "Rate limit headers present"
else
  fail "Rate limit headers missing"
fi
echo ""

# Test 4: Stats endpoint
echo "Test 4: Stats Endpoint"
total=$(curl -s http://localhost:8080/stats | jq '.totalRequests')
if [ "$total" -gt 0 ]; then
  pass "Stats endpoint works (totalRequests: $total)"
else
  fail "Stats endpoint failed"
fi
echo ""

# Test 5: Rate limit /items/* (10/min)
echo "Test 5: Rate Limit /items/* (10/min per IP)"
for i in {1..11}; do
  curl -s http://localhost:8080/items/MLA123456 > /dev/null 2>&1
done

status=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/items/MLA123456)
if [ "$status" = "429" ]; then
  pass "Rate limit triggered correctly on request 12"
else
  fail "Rate limit not triggered (status: $status)"
fi
echo ""

echo "======================================"
echo "✅ Test suite completed!"
```

Guarda este script como `test-all.sh` y ejecútalo:
```bash
chmod +x test-all.sh
./test-all.sh
```

---

## 📊 Checklist de Testing Completo

- [ ] ✅ Health check retorna 200
- [ ] ✅ Proxy GET a /sites funciona
- [ ] ✅ Proxy GET a /categories funciona
- [ ] ✅ Query parameters se reenvían
- [ ] ✅ Headers X-RateLimit-* presentes
- [ ] ✅ Rate limit por IP funciona (1000/min)
- [ ] ✅ Rate limit /items/* funciona (10/min)
- [ ] ✅ Rate limit /categories/* funciona (10000/min)
- [ ] ✅ Respuesta 429 correcta con Retry-After
- [ ] ✅ Stats endpoint funciona
- [ ] ✅ Stats cuenta totalRequests
- [ ] ✅ Stats muestra topPaths
- [ ] ✅ Stats muestra topIps
- [ ] ✅ Stats cuenta rateLimitedRequests
- [ ] ✅ POST /stats/reset funciona
- [ ] ✅ Uptime se incrementa
- [ ] ✅ Errores se reenvían correctamente
- [ ] ✅ Redis conexión funciona
- [ ] ✅ Proxy continúa sin Redis (fail-open)