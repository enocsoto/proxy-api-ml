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

## 🔒 Rate Limiting Rules

Este proxy implementa tres reglas de rate limiting:

### 1. Límite por IP
- **Límite:** 1000 requests por minuto por IP
- **Aplica a:** Todas las requests
- **Key:** IP del cliente

### 2. Límite por Path: /categories/*
- **Límite:** 10000 requests por minuto (global)
- **Aplica a:** Todas las requests a /categories/*
- **Key:** Global para todas las IPs

### 3. Límite Combinado: IP + /items/*
- **Límite:** 10 requests por minuto por IP
- **Aplica a:** Requests a /items/* por cada IP
- **Key:** Combinación de IP + path

## 📊 Headers de Rate Limiting

Todas las respuestas incluyen estos headers:
- \`X-RateLimit-Remaining\`: Requests restantes
- \`X-RateLimit-Reset\`: Timestamp cuando se resetea el límite
- \`Retry-After\`: Segundos para reintentar (solo en 429)

## 🚦 Respuestas

- **200-5xx**: Respuesta transparente desde MercadoLibre API
- **429**: Rate limit excedido
- **502**: Error conectando con API target
- **504**: Timeout de request
      `,
    )
    .setVersion('1.0')
    .addTag('proxy', 'Proxy requests to MercadoLibre API')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('server.port') || 8080;

  await app.listen(port);
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📚 Swagger documentation: http://localhost:${port}/api/docs`);
}
bootstrap();
