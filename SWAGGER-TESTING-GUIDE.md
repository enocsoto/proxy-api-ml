# 🧪 Guía de Testing con Swagger UI

## 📖 Acceso a Swagger

Una vez que el servidor esté corriendo, accede a:
```
http://localhost:8080/api/docs
```

---

## 🎯 Endpoints Disponibles

### 1. **GET /sites/{siteId}** - Información de Sitios
**Rate Limit:** 1,000 req/min por IP

**IDs válidos:**
- `MLA` - Argentina 🇦🇷
- `MLB` - Brasil 🇧🇷
- `MLM` - México 🇲🇽
- `MLC` - Chile 🇨🇱

**Pasos:**
1. En Swagger, abre `GET /sites/{siteId}`
2. Click en "Try it out"
3. Ingresa `siteId`: `MLA`
4. Click en "Execute"

**Resultado esperado:**
```json
{
  "id": "MLA",
  "name": "Argentina",
  "country_id": "AR",
  "sale_fees_mode": "not_free",
  "mercadopago_version": 3,
  "default_currency_id": "ARS"
}
```

---

### 2. **GET /categories/{categoryId}** - Información de Categorías
**Rate Limit:** 10,000 req/min (global)

**IDs válidos (Argentina):**
- `MLA1051` - Celulares y Teléfonos
- `MLA1648` - Computación
- `MLA1144` - Consolas y Videojuegos
- `MLA1000` - Electrónica

**Pasos:**
1. En Swagger, abre `GET /categories/{categoryId}`
2. Click en "Try it out"
3. Ingresa `categoryId`: `MLA1051`
4. Click en "Execute"

**Resultado esperado:**
```json
{
  "id": "MLA1051",
  "name": "Celulares y Teléfonos",
  "picture": "https://...",
  "total_items_in_this_category": 50000,
  "children_categories": [...]
}
```

---

### 3. **GET /items/{itemId}** - Información de Items ⚠️
**Rate Limit:** 10 req/min por IP (MUY ESTRICTO)

**IDs válidos:**
- `MLA810645375` - Ejemplo de producto

**Pasos:**
1. En Swagger, abre `GET /items/{itemId}`
2. Click en "Try it out"
3. Ingresa `itemId`: `MLA810645375`
4. Click en "Execute"

**⚠️ IMPORTANTE:** Solo 10 requests por minuto. Después recibirás error 429.

**Resultado esperado:**
```json
{
  "id": "MLA810645375",
  "title": "Samsung Galaxy...",
  "price": 89999,
  "currency_id": "ARS",
  "available_quantity": 10
}
```

---

### 4. **GET /sites/{siteId}/search** - Búsqueda de Items
**Rate Limit:** 1,000 req/min por IP

**Parámetros query:**
- `q` - Búsqueda (ej: "samsung galaxy")
- `limit` - Cantidad de resultados (5-50)
- `category` - Filtro por categoría (opcional)

**Pasos:**
1. En Swagger, abre `GET /sites/{siteId}/search`
2. Click en "Try it out"
3. Rellena:
   - `siteId`: `MLA`
   - `q`: `samsung`
   - `limit`: `5`
4. Click en "Execute"

**Resultado esperado:**
```json
{
  "site_id": "MLA",
  "query": "samsung",
  "paging": {
    "total": 5000,
    "limit": 5,
    "offset": 0
  },
  "results": [
    {
      "id": "MLA...",
      "title": "Samsung Galaxy...",
      "price": 1299999,
      "thumbnail": "..."
    }
  ]
}
```

---

## 📊 Endpoints de Estadísticas

### **GET /stats** - Ver Estadísticas
**Rate Limit:** Sin límite específico (contador global)

**Pasos:**
1. En Swagger, abre `GET /stats`
2. Click en "Try it out"
3. Click en "Execute"

**Resultado esperado:**
```json
{
  "totalRequests": 1234,
  "rateLimitedRequests": 56,
  "topPaths": [
    { "path": "/sites/MLA", "count": 500 },
    { "path": "/categories/MLA1051", "count": 300 }
  ],
  "topIps": [
    { "ip": "127.0.0.1", "count": 800 }
  ],
  "uptime": 3600,
  "timestamp": "2024-11-01T10:00:00.000Z"
}
```

---

### **POST /stats/reset** - Resetear Estadísticas
**Resultado:** 204 No Content (sin body)

**Pasos:**
1. En Swagger, abre `POST /stats/reset`
2. Click en "Try it out"
3. Click en "Execute"

**Resultado esperado:**
```
Response code: 204
Response body: (vacío)
```

Después de reset, `totalRequests` vuelve a 0.

---

## ✅ Casos de Prueba Recomendados

### Test 1: Request Básico Exitoso
**Objetivo:** Verificar que el proxy funciona

**Pasos:**
1. Ejecuta `GET /sites/MLA`
2. Verifica status: `200`
3. Verifica que tiene `id: "MLA"`
4. Observa headers `X-RateLimit-Remaining`

**Resultado esperado:**
- ✅ Status: 200
- ✅ Body: JSON válido
- ✅ Headers de rate limit presentes

---

### Test 2: Rate Limiting /items/* (10/min por IP)
**Objetivo:** Verificar que el rate limit funciona

**Pasos:**
1. Ejecuta `GET /items/MLA810645375` → OK
2. Repite 9 veces más (total 10)
3. Ejecuta request #11
4. Verifica status: `429 Too Many Requests`
5. Observa header `Retry-After`

**Resultado esperado:**
- ✅ Requests 1-10: Status 200
- ✅ Request 11: Status 429
- ✅ Body: `{ "statusCode": 429, "error": "Too Many Requests" }`
- ✅ Header: `Retry-After: 60`

---

### Test 3: Headers de Rate Limiting
**Objetivo:** Ver cómo cambian los contadores

**Pasos:**
1. Ejecuta `GET /sites/MLA`
2. Observa header: `X-RateLimit-Remaining: 999`
3. Ejecuta nuevamente `GET /sites/MLA`
4. Observa header: `X-RateLimit-Remaining: 998`

**Resultado esperado:**
- ✅ Contador decrementa con cada request
- ✅ `X-RateLimit-Reset` es un timestamp futuro

---

### Test 4: Query Parameters
**Objetivo:** Verificar que los parámetros se reenvían

**Pasos:**
1. Ejecuta `GET /sites/MLA/search` con:
   - `q`: "iphone"
   - `limit`: "5"
2. Verifica que `results.length <= 5`

**Resultado esperado:**
- ✅ Status: 200
- ✅ `paging.limit: 5`
- ✅ Items contienen "iphone" en título

---

### Test 5: Estadísticas
**Objetivo:** Verificar que los stats se registran

**Pasos:**
1. Haz varias requests a `GET /sites/MLA`
2. Ejecuta `GET /stats`
3. Verifica que `totalRequests > 0`
4. Verifica que `/sites/MLA` aparece en `topPaths`

**Resultado esperado:**
- ✅ `totalRequests`: incrementa
- ✅ `topPaths`: contiene `/sites/MLA`
- ✅ `topIps`: contiene tu IP (127.0.0.1)

---

## 📖 Interpretar Respuestas

### ✅ Respuesta Exitosa (200)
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
- ⏰ `X-RateLimit-Reset` = Unix timestamp del reset

---

### ❌ Rate Limit Excedido (429)
```http
HTTP/1.1 429 Too Many Requests
Retry-After: 45
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1698765432

{
  "statusCode": 429,
  "error": "Too Many Requests",
  "message": "Rate limit exceeded for IP xxx.xxx.xxx.xxx on path /items/MLA123",
  "retryAfter": 45
}
```

**Qué hacer:**
- ⏸️ Esperar los segundos indicados en `Retry-After`
- 🔄 Luego reintentar la request

---

### ⚠️ Error del Target API (404, 500, etc.)
```http
HTTP/1.1 404 Not Found

{
  "error": "Not Found",
  "message": "Item not found"
}
```

**Causa:** El recurso no existe en MercadoLibre API

**Qué hacer:**
- Verificar que el ID es correcto
- Probar con un ID de ejemplo válido

---

## 🎓 Tips para Testing Efectivo

### 1. Observa Siempre los Headers
Los headers `X-RateLimit-*` te dicen exactamente cuántas requests te quedan.

### 2. Prueba /items/* Primero
Como solo permite 10 req/min, pruébalo al inicio antes de gastar límites en otros endpoints.

### 3. Usa IDs Reales de Ejemplo
Todos los IDs sugeridos son datos reales de MercadoLibre Argentina:
- Sites: `MLA` (Argentina), `MLB` (Brasil), `MLM` (México)
- Categories: `MLA1051` (Celulares), `MLA1648` (Computación)
- Items: `MLA810645375` (Producto real)

### 4. Compara con la API Original
Puedes comparar directamente en curl:
```bash
# Proxy
curl http://localhost:8080/sites/MLA

# API Original
curl https://api.mercadolibre.com/sites/MLA
```

Las respuestas deberían ser idénticas (excepto headers de rate limit).

### 5. Resetea Stats para Testing Limpio
Si necesitas empezar de cero:
```bash
# En Swagger: POST /stats/reset
# O en terminal:
curl -X POST http://localhost:8080/stats/reset
```

---

## 🐛 Troubleshooting en Swagger

### "Cannot connect to server"
**Causa:** El servidor no está corriendo  
**Solución:**
```bash
yarn run start:dev
```

### "No veo los headers X-RateLimit-*"
**Causa:** Tal vez estás mirando en el JSON body  
**Solución:** En Swagger, abre la pestaña "Response headers" (al lado de "Response body")

### "Siempre recibo 429"
**Causa:** Excediste el límite de `/items/*` (10/min)  
**Solución:**
1. Espera 60 segundos, o
2. Resetea stats: `POST /stats/reset`
3. Luego puedes hacer 10 requests nuevamente

### "404 Not Found en todos los endpoints"
**Causa:** MercadoLibre API está down o URLs no son accesibles  
**Solución:** Verifica conectividad a `https://api.mercadolibre.com`

---

## ✅ Checklist de Testing

- [ ] ✅ Swagger UI carga en http://localhost:8080/api/docs
- [ ] ✅ Endpoint `GET /sites/{siteId}` funciona con MLA
- [ ] ✅ Endpoint `GET /categories/{categoryId}` funciona con MLA1051
- [ ] ✅ Endpoint `GET /items/{itemId}` funciona (primeras 10 requests)
- [ ] ✅ Rate limit se activa en request #11 de `/items/*` (429 error)
- [ ] ✅ Headers `X-RateLimit-*` están presentes
- [ ] ✅ Header `Retry-After` aparece en respuestas 429
- [ ] ✅ Query parameters funcionan en búsqueda
- [ ] ✅ Endpoint `GET /stats` retorna estadísticas
- [ ] ✅ Endpoint `POST /stats/reset` funciona (204 response)
- [ ] ✅ Errores (404) se reenvían correctamente

---

¡Listo! Ahora tienes una guía completa para probar el proxy desde Swagger UI. 🎉

### 2. **GET /categories/{categoryId}** - Información de Categorías
**Propósito:** Obtener información detallada sobre una categoría (incluye subcategorías)  
**Rate Limit:** 10,000 req/min (global, compartido entre todas las IPs)

**Cómo probar:**
1. Haz clic en `GET /categories/{categoryId}`
2. Clic en "Try it out"
3. En el campo `categoryId`, selecciona o ingresa: `MLA1051`
4. Clic en "Execute"

**IDs válidos para probar (categorías reales de Argentina):**
- `MLA1051` - Celulares y Teléfonos 📱
- `MLA1648` - Computación 💻
- `MLA1144` - Consolas y Videojuegos 🎮
- `MLA1000` - Electrónica, Audio y Video 🎧
- `MLA5725` - Accesorios para Vehículos 🚗
- `MLA5726` - Electrodomésticos y Aires Ac. ❄️
- `MLA1574` - Hogar, Muebles y Jardín 🏠
- `MLA1276` - Deportes y Fitness ⚽
- `MLA1430` - Ropa y Accesorios 👕
- `MLA1246` - Belleza y Cuidado Personal 💄

**Resultado esperado (datos reales):**
```json
{
  "id": "MLA1051",
  "name": "Celulares y Teléfonos",
  "picture": "https://http2.mlstatic.com/...",
  "permalink": "https://www.mercadolibre.com.ar/c/MLA1051",
  "total_items_in_this_category": 50000,
  "path_from_root": [
    { "id": "MLA1051", "name": "Celulares y Teléfonos" }
  ],
  "children_categories": [
    { "id": "MLA1055", "name": "Celulares y Smartphones", "total_items_in_this_category": 40000 },
    { "id": "MLA4543", "name": "Accesorios para Celulares", "total_items_in_this_category": 8000 }
  ],
  "attribute_types": "attributes",
  "settings": {
    "catalog_domain": "MLA-CELLPHONES"
  }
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
**Propósito:** Buscar productos en un sitio con filtros  
**Rate Limit:** 1000 req/min por IP

**Cómo probar:**
1. Haz clic en `GET /sites/{siteId}/search`
2. Clic en "Try it out"
3. En `siteId`, selecciona: `MLA`
4. En `q` (query), ingresa: `samsung galaxy`
5. En `limit`, ingresa: `5`
6. (Opcional) En `category`, ingresa: `MLA1051`
7. Clic en "Execute"

**Query examples reales:**
- `samsung galaxy` - Celulares Samsung
- `notebook lenovo` - Laptops Lenovo
- `playstation 5` - Consola PS5
- `zapatillas nike` - Calzado deportivo
- `iphone 15` - Teléfonos Apple

**Filtros útiles:**
- `category`: `MLA1051` (Celulares), `MLA1648` (Computación)
- `limit`: `5`, `10`, `20`, `50`

**Resultado esperado (datos reales):**
```json
{
  "site_id": "MLA",
  "country_default_time_zone": "GMT-03:00",
  "query": "samsung galaxy",
  "paging": {
    "total": 5000,
    "primary_results": 1000,
    "offset": 0,
    "limit": 5
  },
  "results": [
    {
      "id": "MLA123456789",
      "title": "Samsung Galaxy S24 Ultra 256gb Negro",
      "price": 1299999,
      "currency_id": "ARS",
      "available_quantity": 1,
      "sold_quantity": 150,
      "condition": "new",
      "thumbnail": "http://http2.mlstatic.com/D_...",
      "permalink": "https://www.mercadolibre.com.ar/..."
    }
  ],
  "available_filters": [
    { "id": "category", "name": "Categorías", "type": "text" },
    { "id": "state", "name": "Ubicación", "type": "text" }
  ]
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

### 5. Usa IDs Reales
Todos los IDs de ejemplo en Swagger son datos reales de MercadoLibre Argentina:
- Sites: `MLA` (Argentina), `MLB` (Brasil), `MLM` (México)
- Categories: `MLA1051` (Celulares), `MLA1648` (Computación), `MLA1144` (Videojuegos)
- Items: `MLA810645375` (Samsung Galaxy)
- Queries: `samsung galaxy`, `notebook lenovo`, `playstation 5`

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

- [ ] ✅ Swagger UI carga correctamente en http://localhost:8080/api/docs
- [ ] ✅ Endpoint `/sites/{siteId}` funciona con `MLA`
- [ ] ✅ Response de `/sites/MLA` incluye 32 categorías reales
- [ ] ✅ Endpoint `/categories/{categoryId}` funciona con `MLA1051`
- [ ] ✅ Endpoint `/items/{itemId}` funciona (1-10 requests)
- [ ] ✅ Rate limiting se activa en request #11 de `/items/*` (429 error)
- [ ] ✅ Headers `X-RateLimit-*` están presentes en todas las respuestas
- [ ] ✅ Header `Retry-After` aparece en respuestas 429
- [ ] ✅ Query parameters funcionan en `/search` (q, limit, category)
- [ ] ✅ Búsqueda de "samsung galaxy" retorna resultados reales
- [ ] ✅ Estadísticas visibles en `/stats`
- [ ] ✅ Errores (404, 500) se reenvían correctamente desde ML API

---

¡Listo! Ahora tienes una guía completa para probar el proxy desde Swagger UI. 🎉
