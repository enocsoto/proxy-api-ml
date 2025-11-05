# 🧪 Guía de Testing con Swagger UI

## 📖 Acceso a Swagger

Una vez que el servidor esté corriendo, accede a:
```
http://localhost:8080/api/docs
```

## 🎯 Endpoints Disponibles para Testing

El Swagger ahora incluye endpoints específicos y documentados que puedes probar fácilmente:

### 1. **GET /sites/{siteId}** - Información de Sitios
**Propósito:** Obtener información sobre un país/sitio de MercadoLibre  
**Rate Limit:** 1000 req/min por IP

**Cómo probar:**
1. Haz clic en `GET /sites/{siteId}`
2. Clic en "Try it out"
3. En el campo `siteId`, ingresa: `MLA`
4. Clic en "Execute"

**IDs válidos para probar:**
- `MLA` - Argentina
- `MLB` - Brasil
- `MLM` - México
- `MLC` - Chile
- `MCO` - Colombia
- `MLU` - Uruguay

**Resultado esperado:**
```json
{
  "id": "MLA",
  "name": "Argentina",
  "country_id": "AR",
  "default_currency_id": "ARS",
  "decimal_separator": ",",
  "thousands_separator": "."
}
```

---

### 2. **GET /categories/{categoryId}** - Información de Categorías
**Propósito:** Obtener información sobre una categoría  
**Rate Limit:** 10,000 req/min (global, compartido entre todas las IPs)

**Cómo probar:**
1. Haz clic en `GET /categories/{categoryId}`
2. Clic en "Try it out"
3. En el campo `categoryId`, ingresa: `MLA1055`
4. Clic en "Execute"

**IDs válidos para probar:**
- `MLA1055` - Celulares y Teléfonos
- `MLA5725` - Accesorios para Vehículos
- `MLA1648` - Computación
- `MLA1144` - Consolas y Videojuegos
- `MLA1000` - Electrónica, Audio y Video

**Resultado esperado:**
```json
{
  "id": "MLA1055",
  "name": "Celulares y Teléfonos",
  "picture": "https://...",
  "children_categories": [...],
  "path_from_root": [...]
}
```

---

### 3. **GET /items/{itemId}** - Información de Items ⚠️
**Propósito:** Obtener información sobre un producto específico  
**Rate Limit:** ⚠️ **10 req/min por IP (MUY ESTRICTO)**

**Cómo probar:**
1. Haz clic en `GET /items/{itemId}`
2. Clic en "Try it out"
3. En el campo `itemId`, ingresa: `MLA810645375`
4. Clic en "Execute"

**IDs válidos para probar:**
- `MLA810645375` - Celular Samsung
- `MLA1146194594` - Producto de ejemplo
- `MLA923446877` - Producto de ejemplo

**⚠️ IMPORTANTE:** Este endpoint tiene límite de solo 10 requests por minuto. Si haces más de 10 requests seguidos, recibirás error 429.

**Resultado esperado:**
```json
{
  "id": "MLA810645375",
  "title": "Samsung Galaxy S21 128gb 8gb Ram...",
  "price": 89999,
  "currency_id": "ARS",
  "available_quantity": 10,
  "sold_quantity": 50,
  "condition": "new",
  "permalink": "https://..."
}
```

---

### 4. **GET /sites/{siteId}/search** - Búsqueda de Items
**Propósito:** Buscar productos en un sitio  
**Rate Limit:** 1000 req/min por IP

**Cómo probar:**
1. Haz clic en `GET /sites/{siteId}/search`
2. Clic en "Try it out"
3. En `siteId`, ingresa: `MLA`
4. En `q` (query), ingresa: `iphone 13`
5. En `limit`, ingresa: `5`
6. Clic en "Execute"

**Query examples:**
- `iphone 13`
- `notebook gamer`
- `zapatillas nike`
- `samsung galaxy`

**Resultado esperado:**
```json
{
  "site_id": "MLA",
  "query": "iphone 13",
  "paging": {
    "total": 1234,
    "offset": 0,
    "limit": 5
  },
  "results": [
    {
      "id": "MLA123...",
      "title": "iPhone 13 128gb",
      "price": 150000,
      "thumbnail": "https://..."
    }
  ]
}
```

---

### 5. **GET /users/{userId}** - Información de Usuarios
**Propósito:** Obtener información sobre un usuario  
**Rate Limit:** 1000 req/min por IP

**Cómo probar:**
1. Haz clic en `GET /users/{userId}`
2. Clic en "Try it out"
3. En `userId`, ingresa: `179571326`
4. Clic en "Execute"

**Resultado esperado:**
```json
{
  "id": 179571326,
  "nickname": "EXAMPLE_USER",
  "registration_date": "2015-01-01T00:00:00.000Z",
  "country_id": "AR",
  "seller_reputation": {...}
}
```

---

## 🧪 Casos de Prueba Recomendados

### Test 1: Request Básico Exitoso
**Objetivo:** Verificar que el proxy funciona correctamente

**Pasos:**
1. Ejecuta `GET /sites/MLA`
2. Verifica status code: `200`
3. Verifica que el response tiene la estructura esperada
4. Verifica headers `X-RateLimit-Remaining` y `X-RateLimit-Reset`

**Resultado esperado:**
- ✅ Status: 200
- ✅ Headers: `X-RateLimit-Remaining: 999` (o similar)
- ✅ Body: JSON con información del sitio

---

### Test 2: Rate Limiting - Límite Estricto de Items
**Objetivo:** Verificar que el rate limiting funciona para `/items/*`

**Pasos:**
1. Ejecuta `GET /items/MLA810645375` → debería funcionar
2. Repite 9 veces más (total 10 requests)
3. Ejecuta request #11
4. Verifica status code: `429`
5. Verifica header `Retry-After` en la respuesta

**Resultado esperado:**
- ✅ Requests 1-10: Status 200
- ✅ Request 11: Status 429
- ✅ Header `Retry-After: 50` (o similar)
- ✅ Body: `{ "statusCode": 429, "error": "Too Many Requests", ... }`

---

### Test 3: Observar Headers de Rate Limiting
**Objetivo:** Ver cómo cambian los contadores con cada request

**Pasos:**
1. Ejecuta `GET /sites/MLA`
2. Observa header: `X-RateLimit-Remaining: 999`
3. Ejecuta nuevamente `GET /sites/MLA`
4. Observa header: `X-RateLimit-Remaining: 998`
5. Continúa y observa cómo decrementa

**Resultado esperado:**
- ✅ El contador `X-RateLimit-Remaining` decrementa con cada request
- ✅ `X-RateLimit-Reset` se mantiene constante hasta que se resetea

---

### Test 4: Query Parameters
**Objetivo:** Verificar que los query params se reenvían correctamente

**Pasos:**
1. Ejecuta `GET /sites/MLA/search` con:
   - `q`: "iphone"
   - `limit`: "5"
2. Verifica que el resultado tenga máximo 5 items
3. Verifica que los items contengan "iphone" en el título

**Resultado esperado:**
- ✅ Status: 200
- ✅ `results.length <= 5`
- ✅ Items relacionados con la búsqueda

---

### Test 5: Error Handling - Item No Existente
**Objetivo:** Verificar que los errores se reenvían transparentemente

**Pasos:**
1. Ejecuta `GET /items/MLA999999999999` (item que no existe)
2. Verifica status code: probablemente `404`
3. Verifica que el error viene de MercadoLibre API

**Resultado esperado:**
- ✅ Status: 404 (u otro error de la API)
- ✅ Body: Error de MercadoLibre
- ✅ Headers de rate limiting presentes

---

## 📊 Interpretar Respuestas

### Respuesta Exitosa (200)
```http
HTTP/1.1 200 OK
X-RateLimit-Remaining: 995
X-RateLimit-Reset: 1698765432
Content-Type: application/json

{
  "id": "MLA",
  "name": "Argentina",
  ...
}
```

**Qué observar:**
- ✅ Status 200 = Success
- 📊 `X-RateLimit-Remaining: 995` = Te quedan 995 requests
- ⏰ `X-RateLimit-Reset: 1698765432` = Unix timestamp del reset

---

### Rate Limit Excedido (429)
```http
HTTP/1.1 429 Too Many Requests
Retry-After: 45
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1698765432

{
  "statusCode": 429,
  "error": "Too Many Requests",
  "message": "Rate limit exceeded for IP xxx.xxx.xxx.xxx on path /items/MLA123. Try again in 45 seconds",
  "retryAfter": 45
}
```

**Qué hacer:**
- ⏸️ Esperar los segundos indicados en `Retry-After`
- 🕐 O esperar hasta el `X-RateLimit-Reset`
- 🔄 Luego reintentar

---

### Error del Target API (502/504)
```http
HTTP/1.1 502 Bad Gateway

{
  "error": "Bad Gateway",
  "message": "Error connecting to target API",
  "statusCode": 502
}
```

**Posibles causas:**
- 🔴 MercadoLibre API está caída
- 🌐 Problemas de red
- ⏱️ Timeout (si es 504)

---

## 🔍 Ver Estadísticas

Además de probar el proxy, puedes ver estadísticas globales:

**GET /stats**
```bash
curl http://localhost:8080/stats
```

O abre en el navegador:
```
http://localhost:8080/stats
```

**Respuesta:**
```json
{
  "totalRequests": 1234,
  "rateLimitedRequests": 56,
  "topPaths": [
    { "path": "/sites/MLA", "count": 500 },
    { "path": "/categories/MLA1055", "count": 300 }
  ],
  "topIps": [
    { "ip": "127.0.0.1", "count": 800 }
  ],
  "uptime": 3600,
  "timestamp": "2024-11-01T10:00:00.000Z"
}
```

---

## 🎓 Tips para Testing Efectivo

### 1. Observa Siempre los Headers
Los headers `X-RateLimit-*` te dicen exactamente cuántas requests te quedan.

### 2. Prueba el Límite de Items Primero
Como solo permite 10 req/min, pruébalo al inicio para no tener que esperar.

### 3. Usa IDs Reales
Los IDs de ejemplo en Swagger son reales y funcionan:
- Sites: `MLA`, `MLB`, `MLM`
- Categories: `MLA1055`, `MLA5725`
- Items: `MLA810645375`

### 4. Compara con la API Original
Puedes comparar las respuestas:
```bash
# Proxy
curl http://localhost:8080/sites/MLA

# API Original
curl https://api.mercadolibre.com/sites/MLA
```

Deberían ser idénticas (excepto por los headers de rate limiting).

### 5. Resetea Redis si Necesitas
Si te quedas sin requests para testing:
```bash
redis-cli FLUSHALL
```

O usa el endpoint:
```bash
curl -X POST http://localhost:8080/stats/reset
```

---

## 🐛 Troubleshooting

### "Cannot connect to Redis"
**Solución:**
```bash
# Iniciar Redis
redis-server

# O con Docker
docker run -d -p 6379:6379 redis:7-alpine
```

### "Request timeout (504)"
**Causa:** La API de MercadoLibre tardó mucho  
**Solución:** Reintentar la request

### "No veo los headers X-RateLimit-*"
**Causa:** Tal vez estás en la vista de Swagger  
**Solución:** Abre la pestaña "Headers" en la respuesta de Swagger

### "Siempre recibo 429"
**Causa:** Excediste el límite  
**Solución:** 
1. Verifica el header `Retry-After`
2. Espera ese tiempo
3. O resetea Redis: `redis-cli FLUSHALL`

---

## 📚 Recursos Adicionales

- **Swagger UI Oficial:** http://localhost:8080/api/docs
- **Stats Endpoint:** http://localhost:8080/stats
- **API Original:** https://api.mercadolibre.com
- **Documentación ML:** https://developers.mercadolibre.com.ar

---

## ✅ Checklist de Testing

Usa este checklist para verificar que todo funciona:

- [ ] ✅ Swagger UI carga correctamente
- [ ] ✅ Endpoint `/sites/{siteId}` funciona
- [ ] ✅ Endpoint `/categories/{categoryId}` funciona
- [ ] ✅ Endpoint `/items/{itemId}` funciona (1-10 requests)
- [ ] ✅ Rate limiting se activa en request #11 de `/items/*`
- [ ] ✅ Headers `X-RateLimit-*` están presentes
- [ ] ✅ Header `Retry-After` aparece en 429
- [ ] ✅ Query parameters funcionan en `/search`
- [ ] ✅ Estadísticas visibles en `/stats`
- [ ] ✅ Errores (404, 500) se reenvían correctamente

---

¡Listo! Ahora tienes una guía completa para probar el proxy desde Swagger UI. 🎉
