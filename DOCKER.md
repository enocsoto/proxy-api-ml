# 🐳 Docker Deployment Guide

Este proyecto incluye soporte completo para Docker y Docker Compose.

## 📋 Requisitos

- Docker >= 20.10
- Docker Compose >= 2.0

## 🚀 Quick Start

### Opción 1: Usando Docker Compose (Recomendado)

```bash
# Iniciar todos los servicios
docker-compose up -d

# Ver logs
docker-compose logs -f

# Detener servicios
docker-compose down
```

### Opción 2: Usando Makefile

```bash
# Ver comandos disponibles
make help

# Iniciar servicios
make up

# Ver logs
make logs

# Detener servicios
make down
```

## 📦 Servicios

### Redis
- **Imagen:** `redis:7-alpine`
- **Puerto:** 6379
- **Volumen:** `redis-data` (persistencia de datos)
- **Health Check:** `redis-cli ping`

### Proxy (API)
- **Build:** Multi-stage Dockerfile
- **Puerto:** 8080
- **Dependencias:** Redis debe estar healthy
- **Health Check:** HTTP GET a `/`

## 🔧 Configuración

### Variables de Entorno

Editar en `docker-compose.yml`:

```yaml
environment:
  - PORT=8080
  - TARGET_API_BASE_URL=https://api.mercadolibre.com
  - REDIS_HOST=redis
  - RATE_LIMIT_IP_POINTS=1000
  # ... más variables
```

### Usar archivo .env

```bash
# Crear .env para Docker
cp .env.example .env.docker

# Modificar docker-compose.yml
services:
  proxy:
    env_file:
      - .env.docker
```

## 📊 Comandos Útiles

### Logs

```bash
# Todos los logs
docker-compose logs -f

# Solo proxy
docker-compose logs -f proxy

# Solo Redis
docker-compose logs -f redis

# Últimas 100 líneas
docker-compose logs --tail=100
```

### Acceso a Contenedores

```bash
# Shell en el proxy
docker-compose exec proxy sh

# Redis CLI
docker-compose exec redis redis-cli

# Verificar Redis
docker-compose exec redis redis-cli KEYS "*"
```

### Estado de Servicios

```bash
# Ver contenedores
docker-compose ps

# Ver recursos usados
docker stats meli-proxy-app meli-proxy-redis
```

### Reiniciar Servicios

```bash
# Reiniciar todo
docker-compose restart

# Solo proxy
docker-compose restart proxy

# Solo Redis
docker-compose restart redis
```

## 🧪 Testing

### Desde el Host

```bash
# Test básico
curl http://localhost:8080/sites/MLA

# Ver stats
curl http://localhost:8080/stats | jq

# Ver Swagger
open http://localhost:8080/api/docs
```

### Desde otro contenedor

```bash
# Ejecutar en la misma red
docker run --rm --network meli-proxy_meli-network alpine/curl \
  http://proxy:8080/sites/MLA
```

## 🔄 Actualizar Código

```bash
# 1. Rebuild imagen
docker-compose build proxy

# 2. Recrear contenedor
docker-compose up -d --force-recreate proxy

# O en un solo comando
docker-compose up -d --build
```

## 🗑️ Limpieza

### Detener y limpiar

```bash
# Detener servicios
docker-compose down

# Detener y eliminar volúmenes
docker-compose down -v

# Limpiar imágenes no usadas
docker system prune -f
```

### Reset completo

```bash
# Eliminar todo y empezar de cero
docker-compose down -v --remove-orphans
docker system prune -af
docker volume prune -f
```

## 📈 Escalamiento

### Múltiples instancias del proxy

```bash
# Escalar a 3 instancias
docker-compose up -d --scale proxy=3

# Nota: Necesitas un load balancer
# Ejemplo con nginx:
```

```yaml
# Agregar a docker-compose.yml
nginx:
  image: nginx:alpine
  ports:
    - "80:80"
  volumes:
    - ./nginx.conf:/etc/nginx/nginx.conf
  depends_on:
    - proxy
```

## 🔒 Producción

### Mejores Prácticas

1. **Usar secrets para passwords**
```yaml
secrets:
  redis_password:
    file: ./secrets/redis_password.txt

services:
  redis:
    secrets:
      - redis_password
```

2. **Limitar recursos**
```yaml
services:
  proxy:
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M
```

3. **Usar networks isoladas**
```yaml
networks:
  frontend:
    driver: bridge
  backend:
    driver: bridge
    internal: true  # No acceso a internet
```

4. **Health checks robustos**
```yaml
healthcheck:
  test: ["CMD", "wget", "--spider", "-q", "http://localhost:8080/health"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 40s
```

## 🐛 Troubleshooting

### Proxy no inicia

```bash
# Ver logs detallados
docker-compose logs proxy

# Verificar que Redis está healthy
docker-compose ps redis

# Verificar conexión a Redis
docker-compose exec proxy sh -c 'nc -zv redis 6379'
```

### Redis no conecta

```bash
# Verificar que el contenedor está corriendo
docker-compose ps redis

# Ver logs de Redis
docker-compose logs redis

# Verificar red
docker network inspect meli-proxy_meli-network
```

### Puerto ya en uso

```bash
# Cambiar puerto en docker-compose.yml
services:
  proxy:
    ports:
      - "3000:8080"  # Host:Container
```

### Problemas de volumen

```bash
# Eliminar volumen y recrear
docker-compose down -v
docker volume rm meli-proxy_redis-data
docker-compose up -d
```

## 📚 Recursos Adicionales

- [Docker Compose Reference](https://docs.docker.com/compose/compose-file/)
- [Dockerfile Best Practices](https://docs.docker.com/develop/develop-images/dockerfile_best-practices/)
- [Docker Security](https://docs.docker.com/engine/security/)

## 🎯 Checklist de Deployment

- [ ] Construir imagen: `docker-compose build`
- [ ] Verificar health checks
- [ ] Probar localmente: `docker-compose up`
- [ ] Verificar logs: `docker-compose logs`
- [ ] Probar endpoints
- [ ] Verificar stats
- [ ] Configurar límites de recursos
- [ ] Configurar backup de Redis
- [ ] Configurar monitoring
- [ ] Documentar variables de entorno

---

**¡Listo para deployment! 🚀**
