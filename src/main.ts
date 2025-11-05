import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { StatsInterceptor } from './stats/stats/stats.interceptor';
import { StatsService } from './stats/stats.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Enable global stats interceptor
  const statsService = app.get(StatsService);
  app.useGlobalInterceptors(new StatsInterceptor(statsService));

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('MercadoLibre API Proxy')
    .setDescription(
      `
API Proxy transparente para MercadoLibre con rate limiting avanzado.

## � Cómo usar este proxy

Este proxy funciona como un intermediario transparente entre tu aplicación y la API de MercadoLibre.

**Ejemplo:**
\`\`\`bash
# En lugar de:
curl https://api.mercadolibre.com/sites/MLA

# Usas:
curl http://localhost:8080/sites/MLA
\`\`\`

## 🧪 Pruebas en Swagger UI

Puedes probar los endpoints más comunes directamente aquí en Swagger:
- **GET /sites/{siteId}** - Información de países/sitios
- **GET /categories/{categoryId}** - Información de categorías
- **GET /items/{itemId}** - Información de productos (⚠️ límite estricto)
- **GET /sites/{siteId}/search** - Búsqueda de productos
- **GET /users/{userId}** - Información de usuarios

Simplemente haz clic en "Try it out", ingresa los parámetros y ejecuta la request.

## �🔒 Rate Limiting Rules

Este proxy implementa tres reglas de rate limiting que se evalúan en orden:

### 1. Límite por IP de origen
- **Límite:** 1000 requests por minuto
- **Aplica a:** Todas las requests desde la misma IP
- **Ejemplo:** Tu IP solo puede hacer 1000 requests/min a cualquier endpoint

### 2. Límite global para /categories/*
- **Límite:** 10,000 requests por minuto (compartido entre todas las IPs)
- **Aplica a:** Solo requests a paths que empiecen con \`/categories/\`
- **Ejemplo:** Todas las IPs juntas pueden hacer 10k requests/min a categorías

### 3. Límite combinado IP + /items/*
- **Límite:** 10 requests por minuto por IP (⚠️ **MUY ESTRICTO**)
- **Aplica a:** Requests a paths que empiecen con \`/items/\` por cada IP
- **Ejemplo:** Tu IP solo puede hacer 10 requests/min a items

## 📊 Headers de Rate Limiting

Todas las respuestas exitosas incluyen estos headers informativos:

- \`X-RateLimit-Remaining\`: Cuántas requests te quedan
- \`X-RateLimit-Reset\`: Timestamp Unix cuando se resetea el contador

Cuando excedes el límite (respuesta 429):
- \`Retry-After\`: Segundos que debes esperar antes de reintentar

**Ejemplo de respuesta:**
\`\`\`
HTTP/1.1 200 OK
X-RateLimit-Remaining: 995
X-RateLimit-Reset: 1698765432
\`\`\`

## 🚦 Códigos de Respuesta

| Código | Descripción |
|--------|-------------|
| 200-5xx | Respuesta transparente desde MercadoLibre API |
| 429 | ❌ Rate limit excedido - debes esperar |
| 502 | ❌ Error conectando con API de MercadoLibre |
| 504 | ⏱️ Timeout - la request tardó demasiado |

## 💡 Tips para Testing

1. **Probar límite de items:** Haz 11 requests seguidas a \`/items/{itemId}\` - la 11ª será rechazada con 429
2. **Ver estadísticas:** Visita \`/stats\` para ver métricas en tiempo real
3. **Observar headers:** Revisa los headers \`X-RateLimit-*\` en cada respuesta
4. **Usar IDs reales:** Los ejemplos usan IDs reales de MercadoLibre Argentina

## 📚 Endpoints de MercadoLibre

Para más información sobre la API de MercadoLibre:
- [Documentación oficial](https://developers.mercadolibre.com.ar/es_ar/api-docs-es)
- [IDs de sitios](https://api.mercadolibre.com/sites)
- [Categorías de Argentina](https://api.mercadolibre.com/sites/MLA/categories)
      `,
    )
    .setVersion('1.0')
    .addTag('proxy', 'Proxy transparente a MercadoLibre API')
    .addTag('stats', 'Estadísticas del proxy')
    .addServer('http://localhost:8080', 'Development server')
    .addServer('https://your-domain.com', 'Production server')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'MercadoLibre API Proxy - Swagger UI',
    customCss: '.swagger-ui .topbar { display: none }',
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('server.port') || 8080;

  await app.listen(port);
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📚 Swagger documentation: http://localhost:${port}/api/docs`);
}
bootstrap();
