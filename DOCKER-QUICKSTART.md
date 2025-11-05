# 🐳 Guía Rápida de Docker

## 🚀 Levantar la Aplicación con Docker

### 1. Iniciar servicios
```bash
cd meli-api-proxy
docker-compose up -d
```

### 2. Verificar que estén corriendo
```bash
docker-compose ps
```

Deberías ver:
```
NAME                 STATUS         PORTS
meli-proxy-redis     Up (healthy)   0.0.0.0:6379->6379/tcp
meli-proxy-app       Up (healthy)   0.0.0.0:8080->8080/tcp
```

### 3. Probar el proxy
```bash
# Test básico
curl http://localhost:8080/sites/MLA

# Ver estadísticas
curl http://localhost:8080/stats | jq
```

---

## 📊 Ver Logs

```bash
# Todos los servicios
docker-compose logs -f

# Solo proxy
docker-compose logs -f proxy

# Solo Redis
docker-compose logs -f redis
```

---

## 🛠️ Comandos Útiles

```bash
# Detener servicios
docker-compose down

# Reiniciar proxy
docker-compose restart proxy

# Reconstruir después de cambios
docker-compose up -d --build

# Ver recursos usados
docker stats
```

---

## 🧪 Testing en Docker

### Test Rate Limiting
```bash
# 11 requests al endpoint de items (límite: 10/min)
for i in {1..11}; do
  echo "Request $i:"
  curl -i http://localhost:8080/items/MLA810645375 2>&1 | grep -E "HTTP|X-RateLimit"
  sleep 0.5
done
```

### Test Estadísticas
```bash
# Reset
curl -X POST http://localhost:8080/stats/reset

# Hacer requests
curl http://localhost:8080/sites/MLA
curl http://localhost:8080/categories/MLA1051

# Ver stats
curl http://localhost:8080/stats | jq
```

---

## 🔧 Configuración

Las variables de entorno están en `docker-compose.yml`:

```yaml
environment:
  - REDIS_HOST=redis
  - REDIS_PORT=6379
  - RATE_LIMIT_IP_POINTS=1000
  - RATE_LIMIT_ITEMS_POINTS=10
```

Para cambiar los límites, edita `docker-compose.yml` y reinicia:
```bash
docker-compose restart proxy
```

---

## 🏥 Health Checks

```bash
# Redis
docker-compose exec redis redis-cli ping

# Proxy
curl http://localhost:8080/stats
```

---

## 📈 Escalar

```bash
# Levantar 3 instancias del proxy
docker-compose up -d --scale proxy=3

# Verificar
docker-compose ps
```

---

## 🆘 Troubleshooting

### Puerto 8080 en uso
```bash
# Ver qué usa el puerto
lsof -i :8080

# O cambiar puerto en docker-compose.yml
ports:
  - "8081:8080"
```

### Limpiar todo
```bash
docker-compose down -v
docker system prune -a
```

---

## 📚 Documentación Completa

Ver `DOCKER.md` para guía detallada.
