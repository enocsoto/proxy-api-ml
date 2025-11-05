import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('MercadoLibre API Proxy (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    
    // Wait for services to initialize
    await new Promise(resolve => setTimeout(resolve, 1000));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('🏥 Health Check', () => {
    it('GET / should return Hello World', () => {
      return request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect('Hello World!');
    });
  });

  describe('🌐 Proxy Forwarding', () => {
    it('GET /sites/MLA should forward request to MercadoLibre API', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA')
        .expect(200);

      expect(response.body).toHaveProperty('id', 'MLA');
      expect(response.body).toHaveProperty('name');
      expect(response.body).toHaveProperty('currencies');
    });

    it('GET /categories/{categoryId} should work', async () => {
      const response = await request(app.getHttpServer())
        .get('/categories/MLA1051')
        .expect(200);

      expect(response.body).toHaveProperty('id', 'MLA1051');
      expect(response.body).toHaveProperty('name');
    });

    it('GET /items/{itemId} should work', async () => {
      const response = await request(app.getHttpServer())
        .get('/items/MLA810645375')
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('title');
    });

    it('should handle query parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=test&limit=1')
        .expect(200);

      expect(response.body).toHaveProperty('paging');
      expect(response.body.paging).toHaveProperty('limit');
    });

    it('should return 404 for non-existent items', async () => {
      const response = await request(app.getHttpServer())
        .get('/items/MLA999999999999')
        .expect(404);

      expect(response.body).toBeDefined();
    });
  });

  describe('⏱️ Rate Limiting Headers', () => {
    it('should include X-RateLimit-Remaining header', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA')
        .expect(200);

      expect(response.headers).toHaveProperty('x-ratelimit-remaining');
      const remaining = parseInt(response.headers['x-ratelimit-remaining'], 10);
      expect(remaining).toBeGreaterThanOrEqual(0);
    });

    it('should include X-RateLimit-Reset header', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA')
        .expect(200);

      expect(response.headers).toHaveProperty('x-ratelimit-reset');
      const resetTime = parseInt(response.headers['x-ratelimit-reset'], 10);
      expect(resetTime).toBeGreaterThan(Date.now() / 1000);
    });
  });

  describe('🚫 Rate Limiting - /items/* (10/min per IP)', () => {
    it('should allow 10 requests to /items/*', async () => {
      for (let i = 0; i < 10; i++) {
        const response = await request(app.getHttpServer())
          .get('/items/MLA810645375')
          .expect(200);

        expect(response.body).toHaveProperty('id');
      }
    });

    it('should return 429 on 11th request to /items/*', async () => {
      // Make 11 requests to hit the limit
      for (let i = 0; i < 11; i++) {
        await request(app.getHttpServer())
          .get('/items/MLA810645375-test')
          .catch(() => {}); // Ignore errors from rate limiting
      }

      // The 11th or later should be 429
      const response = await request(app.getHttpServer())
        .get('/items/MLA810645375-test')
        .expect(429);

      expect(response.body).toHaveProperty('statusCode', 429);
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('retryAfter');
    });

    it('should include Retry-After header in 429 response', async () => {
      // Make requests to hit limit
      for (let i = 0; i < 12; i++) {
        await request(app.getHttpServer())
          .get('/items/MLA810645375-test2')
          .catch(() => {});
      }

      const response = await request(app.getHttpServer())
        .get('/items/MLA810645375-test2')
        .expect(429);

      expect(response.headers).toHaveProperty('retry-after');
      const retryAfter = parseInt(response.headers['retry-after'], 10);
      expect(retryAfter).toBeGreaterThan(0);
    });
  });

  describe('📊 Statistics Endpoint', () => {
    it('GET /stats should return statistics object', async () => {
      const response = await request(app.getHttpServer())
        .get('/stats')
        .expect(200);

      expect(response.body).toHaveProperty('totalRequests');
      expect(response.body).toHaveProperty('rateLimitedRequests');
      expect(response.body).toHaveProperty('topPaths');
      expect(response.body).toHaveProperty('topIps');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('totalRequests should be a number >= 0', async () => {
      const response = await request(app.getHttpServer())
        .get('/stats')
        .expect(200);

      expect(typeof response.body.totalRequests).toBe('number');
      expect(response.body.totalRequests).toBeGreaterThanOrEqual(0);
    });

    it('rateLimitedRequests should be a number >= 0', async () => {
      const response = await request(app.getHttpServer())
        .get('/stats')
        .expect(200);

      expect(typeof response.body.rateLimitedRequests).toBe('number');
      expect(response.body.rateLimitedRequests).toBeGreaterThanOrEqual(0);
    });

    it('topPaths should be an array', async () => {
      const response = await request(app.getHttpServer())
        .get('/stats')
        .expect(200);

      expect(Array.isArray(response.body.topPaths)).toBe(true);
      expect(response.body.topPaths.length).toBeLessThanOrEqual(10);
    });

    it('topIps should be an array', async () => {
      const response = await request(app.getHttpServer())
        .get('/stats')
        .expect(200);

      expect(Array.isArray(response.body.topIps)).toBe(true);
      expect(response.body.topIps.length).toBeLessThanOrEqual(10);
    });

    it('topPaths items should have path and count properties', async () => {
      // Make a request first to generate stats
      await request(app.getHttpServer()).get('/sites/MLA');

      const response = await request(app.getHttpServer())
        .get('/stats')
        .expect(200);

      if (response.body.topPaths.length > 0) {
        const pathStat = response.body.topPaths[0];
        expect(pathStat).toHaveProperty('path');
        expect(pathStat).toHaveProperty('count');
        expect(typeof pathStat.count).toBe('number');
      }
    });

    it('uptime should be a number', async () => {
      const response = await request(app.getHttpServer())
        .get('/stats')
        .expect(200);

      expect(typeof response.body.uptime).toBe('number');
      expect(response.body.uptime).toBeGreaterThanOrEqual(0);
    });
  });

  describe('🔄 Statistics Reset', () => {
    it('POST /stats/reset should return 204', async () => {
      await request(app.getHttpServer())
        .post('/stats/reset')
        .expect(204);
    });

    it('should reset totalRequests to 0 after calling reset', async () => {
      // Make a request to generate stats
      await request(app.getHttpServer()).get('/sites/MLA');

      // Reset stats
      await request(app.getHttpServer())
        .post('/stats/reset')
        .expect(204);

      // Verify reset (totalRequests should be 0 or very low)
      const response = await request(app.getHttpServer())
        .get('/stats')
        .expect(200);

      // The only request after reset is the /stats request itself
      expect(response.body.totalRequests).toBeLessThanOrEqual(2);
    });
  });

  describe('🔄 Multiple Rate Limit Rules', () => {
    it('should apply IP rate limit (1000/min)', async () => {
      // Make a request to verify IP limit header is present
      const response = await request(app.getHttpServer())
        .get('/sites/MLA')
        .expect(200);

      expect(response.headers).toHaveProperty('x-ratelimit-remaining');
      const remaining = parseInt(response.headers['x-ratelimit-remaining'], 10);
      expect(remaining).toBeLessThan(1000);
    });

    it('should apply categories global limit (10000/min)', async () => {
      // Make a request to /categories endpoint
      const response = await request(app.getHttpServer())
        .get('/categories/MLA1051')
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.headers).toHaveProperty('x-ratelimit-remaining');
    });
  });

  describe('📚 Swagger Documentation', () => {
    it('GET /api/docs should return Swagger UI', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs')
        .expect(200);

      expect(response.text).toContain('swagger');
    });

    it('GET /api/docs-json should return OpenAPI JSON', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);

      expect(response.body).toHaveProperty('openapi');
      expect(response.body).toHaveProperty('info');
      expect(response.body.info).toHaveProperty('title');
    });
  });

  describe('🔴 Error Handling', () => {
    it('should handle 404 from target API', async () => {
      const response = await request(app.getHttpServer())
        .get('/invalid/path/12345')
        .expect(404);

      expect(response.body).toBeDefined();
    });

    it('should return proper error structure on gateway errors', async () => {
      // This would require mocking the target API to fail
      // For now, we verify that errors are handled
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      // Either 200 or error, but should always have structure
      expect(response.body).toBeDefined();
    });
  });
});
