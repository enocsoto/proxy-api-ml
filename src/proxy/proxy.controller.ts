import {
  All,
  Controller,
  Req,
  Res,
  Logger,
  HttpException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { ProxyService } from './proxy.service';
import { RateLimitGuard } from '../rate-limiter/rate-limit/rate-limit.guard';
import { StatsService } from '../stats/stats.service';

@ApiTags('proxy')
@Controller()
@UseGuards(RateLimitGuard)
export class ProxyController {
  private readonly logger = new Logger(ProxyController.name);

  constructor(
    private readonly proxyService: ProxyService,
    private readonly statsService: StatsService,
  ) {}

  // Catch-all route - Proxy transparente
  @All('*')
  @ApiOperation({
    summary: 'Proxy transparente a MercadoLibre API',
    description: `
Reenvía cualquier request HTTP a https://api.mercadolibre.com de forma transparente.
Todos los query parameters, headers y body se reenvían al API target.

## 🔒 Rate Limiting

Este proxy implementa 3 reglas de rate limiting:

1. **Por IP de origen:** 1000 requests/minuto
2. **Path /categories/*:** 10,000 requests/minuto (global)
3. **IP + Path /items/*:** 10 requests/minuto (más restrictivo)

## 🧪 Testing desde Swagger

**Nota:** Swagger no permite probar paths dinámicos fácilmente.
Para probar este proxy, usa **curl** o **Postman**:

\`\`\`bash
# Ejemplos con curl:
curl http://localhost:8080/sites/MLA
curl http://localhost:8080/categories/MLA1051
curl http://localhost:8080/items/MLA810645375

# Con header X-Forwarded-For para simular IP:
curl -H "X-Forwarded-For: 192.168.1.100" http://localhost:8080/sites/MLA
\`\`\`

## 📊 Ejemplos de Endpoints Disponibles

- \`GET /sites/MLA\` - Información de Argentina
- \`GET /categories/MLA1051\` - Categoría Celulares
- \`GET /items/MLA810645375\` - Item específico (⚠️ límite 10/min)
    `,
  })
  @ApiResponse({
    status: 200,
    description: 'Successful response from MercadoLibre API',
    headers: {
      'X-RateLimit-Remaining': {
        description: 'Number of requests remaining',
        schema: { type: 'integer' },
      },
      'X-RateLimit-Reset': {
        description: 'Unix timestamp when rate limit resets',
        schema: { type: 'integer' },
      },
    },
  })
  @ApiResponse({
    status: 429,
    description: 'Rate limit exceeded',
    headers: {
      'Retry-After': {
        description: 'Seconds to wait before retrying',
        schema: { type: 'integer' },
      },
    },
    content: {
      'application/json': {
        example: {
          statusCode: 429,
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: 60,
        },
      },
    },
  })
  @ApiResponse({
    status: 502,
    description: 'Error connecting to target API',
    content: {
      'application/json': {
        example: {
          error: 'Bad Gateway',
          message: 'Error connecting to target API',
        },
      },
    },
  })
  @ApiResponse({
    status: 504,
    description: 'Request timeout',
    content: {
      'application/json': {
        example: {
          error: 'Gateway Timeout',
          message: 'Request timeout',
        },
      },
    },
  })
  @ApiHeader({
    name: 'X-Forwarded-For',
    required: false,
    description: 'Client IP address (for rate limiting behind proxies)',
  })
  async proxyRequest(@Req() req: Request, @Res() res: Response) {
    try {
      const method = req.method;
      const path = req.url;
      const headers = req.headers;
      const body = req.body;
      const query = req.query;

      const clientIp =
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        req.ip ||
        req.socket.remoteAddress ||
        'unknown';

      this.logger.log(`${method} ${path} - IP: ${clientIp}`);

      await Promise.all([
        this.statsService.incrementTotalRequests(),
        this.statsService.recordPath(path),
        this.statsService.recordIp(clientIp),
      ]);

      // Forward request to target API
      const response = await this.proxyService.forwardRequest(
        method,
        path,
        headers as Record<string, any>,
        body,
        query as Record<string, any>,
      );

      // Copy response headers
      Object.entries(response.headers).forEach(([key, value]) => {
        res.setHeader(key, value);
      });

      // Send response with same status code
      return res.status(response.status).json(response.data);
    } catch (error) {
      this.logger.error('Error in proxy controller', error);

      // Handle errors with consistent format
      const status = error instanceof HttpException ? error.getStatus() : 500;
      const message = error?.message || 'Internal server error';

      return res.status(status).json({
        error: 'Proxy Error',
        message,
        statusCode: status,
      });
    }
  }
}
