# 🚀 MercadoLibre API Proxy

API Proxy transparente para MercadoLibre con rate limiting avanzado construido con NestJS.

## ✨ Características

- ✅ **Proxy HTTP Transparente** - Reenvía requests a MercadoLibre API manteniendo headers, query params y body
- ✅ **Rate Limiting Avanzado** - 3 reglas configurables usando Redis
- ✅ **Headers Informativos** - X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After
- ✅ **Documentación Swagger** - API completamente documentada en /api/docs
- ✅ **Manejo de Errores** - Respuestas 429, 502, 504 con formato consistente
- ✅ **Configuración Centralizada** - Variables de entorno con validación
- ✅ **TypeScript** - Tipado estático completo
- ✅ **Logging** - Logs detallados de requests y rate limiting

## 🔒 Rate Limiting

El proxy implementa tres reglas de rate limiting:

### 1. Límite por IP
- **Límite:** 1000 requests por minuto
- **Aplica a:** Todas las requests
- **Identificador:** IP del cliente

### 2. Límite por Path: /categories/*
- **Límite:** 10,000 requests por minuto (global)
- **Aplica a:** Todas las requests a /categories/*
- **Identificador:** Global para todas las IPs

### 3. Límite Combinado: IP + /items/*
- **Límite:** 10 requests por minuto por IP
- **Aplica a:** Requests a /items/* de cada IP
- **Identificador:** Combinación de IP + path

### Headers de Rate Limiting

```
X-RateLimit-Remaining: 995
X-RateLimit-Reset: 1698765432
Retry-After: 60  (solo en respuestas 429)
```

## 📋 Estado del Proyecto

### ✅ PROYECTO COMPLETO (100%)

#### Core Features (MVP)
- ✅ **Fase 1:** Inicialización del Proyecto
- ✅ **Fase 2:** Configuración Global
- ✅ **Fase 3:** Módulo Proxy Básico
- ✅ **Fase 4:** Rate Limiting con Redis
- ✅ **Fase 5:** Documentación Swagger
- ✅ **Fase 6:** README y Documentación Completa

#### Bonus Features
- ✅ **Fase 7:** Sistema de Estadísticas
  - Contador de requests totales
  - Contador de requests bloqueados
  - Top 10 paths más solicitados
  - Top 10 IPs con más requests
  - Uptime del servidor
  - Endpoint GET /stats
  - Endpoint POST /stats/reset
- ✅ **Fase 8:** Docker & Docker Compose
  - Dockerfile multi-stage optimizado
  - docker-compose.yml con Redis
  - Makefile con comandos útiles
  - Health checks configurados
  - Documentación completa (DOCKER.md)

**Status:** 🎉 Proyecto 100% funcional y listo para producción

## 🛠️ Tecnologías

- **NestJS** - Framework Node.js
- **TypeScript** - Tipado estático
- **Axios** - Cliente HTTP
- **ioredis** - Cliente Redis
- **rate-limiter-flexible** - Rate limiting distribuido
- **Swagger** - Documentación API
- **class-validator** - Validación de datos

## 📦 Requisitos Previos

- Node.js >= 18
- Yarn
- Redis (para rate limiting)

## 📁 Estructura del Proyecto

```
src/
├── config/
│   └── configuration.ts              # Configuración centralizada
├── proxy/
│   ├── proxy.module.ts               # Módulo proxy
│   ├── proxy.controller.ts           # Controller con catch-all route
│   └── proxy.service.ts              # Lógica de forwarding
├── rate-limiter/
│   ├── rate-limiter.module.ts        # Módulo rate limiting
│   ├── rate-limiter.service.ts       # Servicio con 3 limiters
│   ├── interfaces/
│   │   └── rate-limit.interface.ts   # Interfaces TypeScript
│   └── rate-limit/
│       └── rate-limit.guard.ts       # Guard NestJS
├── common/                            # Utilidades compartidas
├── app.module.ts                      # Módulo raíz
└── main.ts                            # Bootstrap + Swagger
```

## 🏗️ Arquitectura

### Flujo de una Request

```
Client Request
    ↓
┌─────────────────────┐
│  ProxyController    │  ← Catch-all route (@All '*')
└─────────────────────┘
    ↓
┌─────────────────────┐
│  RateLimitGuard     │  ← Verifica límites con Redis
└─────────────────────┘
    ↓ (allowed)
┌─────────────────────┐
│  ProxyService       │  ← Forward request
└─────────────────────┘
    ↓
┌─────────────────────┐
│ MercadoLibre API    │
└─────────────────────┘
    ↓
┌─────────────────────┐
│  Response + Headers │  ← X-RateLimit-*, mismo status
└─────────────────────┘
    ↓
Client Response
```

### Decisiones Técnicas

#### ¿Por qué NestJS?
- Arquitectura modular y escalable
- Dependency Injection nativa
- Guards, Interceptors, Pipes out-of-the-box
- Excelente integración con TypeScript
- Ecosystem maduro (Swagger, Testing, etc.)

#### ¿Por qué rate-limiter-flexible?
- Algoritmos probados (Sliding Window, Token Bucket)
- Soporte nativo para Redis clustering
- Más flexible que @nestjs/throttler
- Manejo de múltiples reglas simultáneas
- Performance optimizado para alta concurrencia

#### ¿Por qué Redis?
- **Distribución:** Compartir límites entre múltiples instancias
- **Performance:** Operaciones atómicas <1ms
- **TTL automático:** Keys expiran automáticamente
- **Persistencia opcional:** Mantener datos entre reinicios
- **Horizontal scaling:** Cluster mode para millones de keys

#### Estrategia Fail-Open
El servicio usa **fail-open** cuando Redis no está disponible:
- ✅ **Pro:** Alta disponibilidad del servicio
- ⚠️ **Con:** Límites no se aplican temporalmente
- 📊 **Alternativa:** Cambiar a fail-closed en producción crítica

Para cambiar a fail-closed, modificar en `rate-limiter.service.ts`:
```typescript
// Retornar false en lugar de true
return { allowed: false }; // Bloquear si Redis falla
```

## 📝 Variables de Entorno

Ver `.env.example` para todas las variables disponibles.

### Server
- `PORT` - Puerto del servidor (default: 8080)
- `NODE_ENV` - Entorno de ejecución (development/production)

### Target API
- `TARGET_API_BASE_URL` - URL base de MercadoLibre API (default: https://api.mercadolibre.com)
- `TARGET_API_TIMEOUT` - Timeout en ms (default: 30000)

### Redis
- `REDIS_HOST` - Host de Redis (default: localhost)
- `REDIS_PORT` - Puerto de Redis (default: 6379)
- `REDIS_PASSWORD` - Password de Redis (opcional)
- `REDIS_DB` - Número de base de datos (default: 0)

### Rate Limiting
- `RATE_LIMIT_IP_POINTS` - Límite por IP (default: 1000)
- `RATE_LIMIT_IP_DURATION` - Duración en segundos (default: 60)
- `RATE_LIMIT_CATEGORIES_POINTS` - Límite para /categories/* (default: 10000)
- `RATE_LIMIT_CATEGORIES_DURATION` - Duración en segundos (default: 60)
- `RATE_LIMIT_ITEMS_POINTS` - Límite para /items/* por IP (default: 10)
- `RATE_LIMIT_ITEMS_DURATION` - Duración en segundos (default: 60)

## 🐛 Troubleshooting

### El servidor no inicia

**Error: Cannot find module**
```bash
# Reinstalar dependencias
rm -rf node_modules yarn.lock
yarn install
```

**Error: Port 8080 already in use**
```bash
# Encontrar y matar proceso
lsof -ti:8080 | xargs kill -9

# O cambiar puerto en .env
PORT=3000
```

### Redis no conecta

**Error: Connection refused**
```bash
# Verificar si Redis está corriendo
redis-cli ping

# Iniciar Redis
# macOS:
brew services start redis

# Docker:
docker run -d -p 6379:6379 redis:alpine

# Linux:
sudo systemctl start redis
```

**Error: Authentication required**
```bash
# Agregar password en .env
REDIS_PASSWORD=tu_password
```

### Rate limiting no funciona

**Problema: Todos los requests pasan sin límite**
```bash
# Verificar conexión a Redis
redis-cli ping

# Ver logs del servidor
# Buscar: "✅ Connected to Redis"

# Ver keys en Redis
redis-cli KEYS "rl:*"
```

**Problema: Límites muy estrictos**
```bash
# Limpiar Redis
redis-cli FLUSHDB

# O ajustar límites en .env
RATE_LIMIT_IP_POINTS=5000
```

### Proxy retorna errores

**502 Bad Gateway**
- Verificar que TARGET_API_BASE_URL es correcta
- Verificar conectividad de red
- Revisar logs del servidor

**504 Gateway Timeout**
- Aumentar timeout: `TARGET_API_TIMEOUT=60000`
- Verificar latencia con MercadoLibre API
- Revisar conectividad de red

### Performance

**Latencia alta**
```bash
# Verificar latencia de Redis
redis-cli --latency

# Verificar latencia de MercadoLibre API
curl -w "@-" -o /dev/null -s https://api.mercadolibre.com/sites/MLA <<'EOF'
    time_namelookup:  %{time_namelookup}\n
       time_connect:  %{time_connect}\n
  time_appconnect:  %{time_appconnect}\n
    time_redirect:  %{time_redirect}\n
 time_starttransfer:  %{time_starttransfer}\n
                    ----------\n
         time_total:  %{time_total}\n
EOF
```

## 🔒 Seguridad en Producción

### Recomendaciones

1. **HTTPS obligatorio**
```typescript
// main.ts
app.enableCors({
  origin: ['https://tu-dominio.com'],
  credentials: true,
});
```

2. **Helmet para security headers**
```bash
yarn add helmet
```
```typescript
import helmet from 'helmet';
app.use(helmet());
```

3. **Rate limiting más estricto**
```env
RATE_LIMIT_IP_POINTS=100
RATE_LIMIT_ITEMS_POINTS=5
```

4. **Autenticación con API Keys**
```typescript
// Crear guard de autenticación
@UseGuards(ApiKeyGuard, RateLimitGuard)
```

5. **Logging estructurado**
```bash
yarn add winston
```

6. **Monitoring y Alertas**
- Integrar con Prometheus/Grafana
- Alertas de Redis down
- Alertas de rate limit exceeded

## 🚀 Deployment

### Docker (Recomendado)

Ver [DOCKER.md](./DOCKER.md) para guía completa.

```bash
# Quick start
docker-compose up -d

# Ver logs
docker-compose logs -f

# Detener
docker-compose down
```

O usando Makefile:
```bash
make up      # Iniciar
make logs    # Ver logs
make down    # Detener
make help    # Ver todos los comandos
```

### Heroku
```bash
# Agregar Procfile
echo "web: yarn run start:prod" > Procfile

# Deploy
heroku create
heroku addons:create heroku-redis:hobby-dev
git push heroku main
```

### AWS/GCP/Azure
- Usar Redis managed (ElastiCache, Cloud Memorystore, Azure Cache)
- Auto-scaling basado en CPU
- Load balancer con health checks en `/`
- Logs a CloudWatch/Stackdriver/Azure Monitor

## 📊 Monitoreo

### Health Check
```bash
curl http://localhost:8080/
# Debería retornar: "Hello World!"
```

### Ver Rate Limit Stats
```bash
# Requests totales por IP
redis-cli KEYS "rl:ip:*"

# Ver valor de una key
redis-cli GET "rl:ip:127.0.0.1"
```

### Logs
```bash
# Ver logs en tiempo real
yarn run start:dev

# Buscar errores
yarn run start:dev 2>&1 | grep ERROR

# Buscar rate limits
yarn run start:dev 2>&1 | grep "Rate limit"
```

## 🚀 Instalación y Uso

### 1. Clonar e Instalar

```bash
# Instalar dependencias
yarn install
```

### 2. Configurar Redis

```bash
# Opción 1: Con Docker
docker run -d -p 6379:6379 redis:alpine

# Opción 2: Instalar localmente (macOS)
brew install redis
brew services start redis
```

### 3. Configurar Variables de Entorno

```bash
# Copiar archivo de ejemplo
cp .env.example .env

# Las variables por defecto ya están configuradas para desarrollo local
# Puedes editarlas si necesitas cambiar puertos o límites
```

### 4. Iniciar la Aplicación

```bash
# Modo desarrollo (recompila automáticamente)
yarn run start:dev

# Modo producción
yarn run build
yarn run start:prod
```

La aplicación estará disponible en:
- **API:** http://localhost:8080
- **Swagger:** http://localhost:8080/api/docs
- **Stats:** http://localhost:8080/stats

## 📚 Ejemplos de Uso

### GET - Obtener información de un sitio

```bash
curl http://localhost:8080/sites/MLA
```

### GET - Obtener categorías

```bash
curl http://localhost:8080/categories/MLA1055
```

### GET - Obtener items con query parameters

```bash
curl "http://localhost:8080/items?ids=MLA1,MLA2"
```

### GET - Ver headers de rate limiting

```bash
curl -i http://localhost:8080/sites/MLA
# Verás headers como:
# X-RateLimit-Remaining: 999
# X-RateLimit-Reset: 1698765492
```

### Probar Rate Limiting

```bash
# Hacer múltiples requests rápidas a /items/* (límite: 10/min)
for i in {1..12}; do
  echo "Request $i:"
  curl -i http://localhost:8080/items/MLA123 2>&1 | grep -E "HTTP|RateLimit|Retry"
  sleep 0.1
done

# Las últimas requests deberían recibir 429 Too Many Requests
```

### Ver Estadísticas

```bash
# Ver stats en formato JSON
curl http://localhost:8080/stats | jq

# Ejemplo de respuesta:
{
  "totalRequests": 1542,
  "rateLimitedRequests": 23,
  "topPaths": [
    { "path": "/sites/MLA", "count": 450 },
    { "path": "/items/MLA123", "count": 320 }
  ],
  "topIps": [
    { "ip": "127.0.0.1", "count": 890 },
    { "ip": "192.168.1.100", "count": 652 }
  ],
  "uptime": 3600,
  "timestamp": "2025-11-01T10:30:00.000Z"
}
```

## 🧪 Testing

```bash
# Tests unitarios
yarn run test

# Tests e2e
yarn run test:e2e

# Coverage
yarn run test:cov
```

## 🤝 Contribuir

1. Fork el proyecto
2. Crear feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a branch (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto es parte del desafío técnico de MercadoLibre.

## 🙏 Agradecimientos

- [NestJS](https://nestjs.com/) - Framework
- [MercadoLibre](https://developers.mercadolibre.com/) - API
- [rate-limiter-flexible](https://github.com/animir/node-rate-limiter-flexible) - Rate limiting

---

**Desarrollado con ❤️ para el desafío de MercadoLibre**

## Project setup

```bash
$ yarn install
```

## Compile and run the project

```bash
# development
$ yarn run start

# watch mode
$ yarn run start:dev

# production mode
$ yarn run start:prod
```

## Run tests

```bash
# unit tests
$ yarn run test

# e2e tests
$ yarn run test:e2e

# test coverage
$ yarn run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
