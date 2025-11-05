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
Proxy transparente a la API de MercadoLibre con rate limiting configurable y estadísticas en tiempo real.

---

## 🎯 ¿Qué es este Proxy?

Este servicio actúa como intermediario entre tu aplicación y la API de MercadoLibre, agregando:
- ✅ **Rate Limiting** configurable por IP y endpoint
- ✅ **Estadísticas** en tiempo real de uso
- ✅ **Headers informativos** de límites disponibles
- ✅ **Escalabilidad horizontal** para alto tráfico

      `,
    )
    .setVersion('1.0.0')
    .setLicense('MIT', 'https://opensource.org/licenses/MIT')
    .addTag('proxy', '🌐 Proxy a MercadoLibre API')
    .addTag('stats', '📊 Estadísticas y Monitoreo')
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
