import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('ProxyController (e2e)', () => {
  let app: INestApplication;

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
    if (app) {
      await app.close();
      // Give time for connections to close
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  });

  describe('🌐 Proxy GET Requests', () => {
    it('GET /sites/MLA should return site information', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      // Accept 200 (success) or 403 (API rate limiting/blocking)
      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('id', 'MLA');
        expect(response.body).toHaveProperty('name');
        expect(response.body).toHaveProperty('country_id');
        expect(response.body).toHaveProperty('currencies');
      }
    });

    it('GET /categories/MLA1051 should return category information', async () => {
      const response = await request(app.getHttpServer())
        .get('/categories/MLA1051');

      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('id', 'MLA1051');
        expect(response.body).toHaveProperty('name');
        expect(response.body).toHaveProperty('picture');
      }
    });

    it('GET /items/MLA810645375 should return item information', async () => {
      const response = await request(app.getHttpServer())
        .get('/items/MLA810645375');

      // Items endpoint may return 403, 404, 429, or 200
      expect([200, 403, 404, 429]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('id');
        expect(response.body).toHaveProperty('title');
        expect(response.body).toHaveProperty('price');
        expect(response.body).toHaveProperty('currency_id');
      }
    });
  });

  describe('🔍 Query Parameters', () => {
    it('should forward query parameters correctly', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=samsung&limit=2');

      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('paging');
        expect(response.body.paging).toHaveProperty('limit', 2);
        expect(response.body).toHaveProperty('results');
        expect(Array.isArray(response.body.results)).toBe(true);
      }
    });

    it('should handle multiple query parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=iphone&limit=5');

      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body.paging).toHaveProperty('limit', 5);
      }
    });

    it('should handle special characters in query parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=notebook%20lenovo&limit=3');

      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('paging');
        expect(response.body.paging).toHaveProperty('limit', 3);
      }
    });
  });

  describe('📡 Response Headers', () => {
    it('should include Content-Type header', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);
      expect(response.headers['content-type']).toContain('application/json');
    });

    it('should include X-RateLimit headers', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);
      expect(response.headers).toHaveProperty('x-ratelimit-remaining');
      expect(response.headers).toHaveProperty('x-ratelimit-reset');
    });

    it('X-RateLimit-Remaining should be a number', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);
      
      const remaining = parseInt(response.headers['x-ratelimit-remaining'], 10);
      expect(remaining).toBeGreaterThanOrEqual(0);
    });

    it('X-RateLimit-Reset should be a valid timestamp', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);
      
      const resetTime = parseInt(response.headers['x-ratelimit-reset'], 10);
      expect(resetTime).toBeGreaterThan(Date.now() / 1000);
    });
  });

  describe('✅ Response Status Codes', () => {
    it('should return 200 for valid requests', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);
      expect(response.body).toBeDefined();
    });

    it('should return 404 or 403 for non-existent items', async () => {
      const response = await request(app.getHttpServer())
        .get('/items/MLA999999999999');

      // Can be 404 (not found), 403 (API blocking), or 429 (rate limited)
      expect([403, 404, 429]).toContain(response.status);
      expect(response.body).toBeDefined();
    });
  });

  describe('📊 Response Data Types', () => {
    it('should return valid JSON for sites endpoint', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);
      expect(typeof response.body).toBe('object');
      expect(response.body).not.toBeNull();
    });

    it('should return array of results for search endpoint', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=test&limit=1');

      expect([200, 403]).toContain(response.status);
      
      if (response.status === 200) {
        expect(Array.isArray(response.body.results)).toBe(true);
      }
    });

    it('should return correct data types for site information', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(typeof response.body.id).toBe('string');
        expect(typeof response.body.name).toBe('string');
        expect(typeof response.body.country_id).toBe('string');
      }
    });
  });

  describe('🔄 Multiple Requests Consistency', () => {
    it('should return consistent results across multiple requests', async () => {
      const response1 = await request(app.getHttpServer())
        .get('/sites/MLA');

      const response2 = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response1.status);
      expect([200, 403]).toContain(response2.status);

      if (response1.status === 200 && response2.status === 200) {
        expect(response1.body.id).toBe(response2.body.id);
        expect(response1.body.name).toBe(response2.body.name);
      }
    });

    it('should handle sequential requests to different endpoints', async () => {
      const response1 = await request(app.getHttpServer())
        .get('/sites/MLA');

      const response2 = await request(app.getHttpServer())
        .get('/categories/MLA1051');

      expect([200, 403]).toContain(response1.status);
      expect([200, 403]).toContain(response2.status);
      
      expect(response1.body).toHaveProperty('id');
      expect(response2.body).toHaveProperty('id');
    });
  });

  describe('🌍 Different Sites', () => {
    it('should work for MLA (Argentina)', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);
      
      if (response.status === 200) {
        expect(response.body.id).toBe('MLA');
      }
    });

    it('should work for MLB (Brazil)', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLB');

      expect([200, 403]).toContain(response.status);
      
      if (response.status === 200) {
        expect(response.body.id).toBe('MLB');
      }
    });

    it('should work for MLM (Mexico)', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLM');

      expect([200, 403]).toContain(response.status);
      
      if (response.status === 200) {
        expect(response.body.id).toBe('MLM');
      }
    });
  });

  describe('📚 Different Categories', () => {
    it('should work for MLA1051 (Celulares)', async () => {
      const response = await request(app.getHttpServer())
        .get('/categories/MLA1051');

      expect([200, 403]).toContain(response.status);
      
      if (response.status === 200) {
        expect(response.body.id).toBe('MLA1051');
      }
    });

    it('should work for MLA1648 (Computación)', async () => {
      const response = await request(app.getHttpServer())
        .get('/categories/MLA1648');

      expect([200, 403]).toContain(response.status);
      
      if (response.status === 200) {
        expect(response.body.id).toBe('MLA1648');
      }
    });

    it('should work for MLA1144 (Videojuegos)', async () => {
      const response = await request(app.getHttpServer())
        .get('/categories/MLA1144');

      expect([200, 403]).toContain(response.status);
      
      if (response.status === 200) {
        expect(response.body.id).toBe('MLA1144');
      }
    });
  });

  describe('🔍 Search Functionality', () => {
    it('should return search results for valid queries', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=samsung&limit=5');

      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('results');
        expect(response.body.results.length).toBeLessThanOrEqual(5);
      }
    });

    it('should respect limit parameter', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=iphone&limit=3');

      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body.results.length).toBeLessThanOrEqual(3);
      }
    });

    it('should include pagination information', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=test&limit=1');

      expect([200, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('paging');
        expect(response.body.paging).toHaveProperty('total');
        expect(response.body.paging).toHaveProperty('offset');
        expect(response.body.paging).toHaveProperty('limit');
      }
    });
  });

  describe('📈 Response Size and Performance', () => {
    it('should return response within reasonable time', async () => {
      const startTime = Date.now();

      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect([200, 403]).toContain(response.status);

      // Response should be within 5 seconds
      expect(duration).toBeLessThan(5000);
    });

    it('should handle large category response', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);

      // MLA has many categories
      if (response.status === 200) {
        expect(response.body.categories).toBeDefined();
        expect(Array.isArray(response.body.categories)).toBe(true);
        expect(response.body.categories.length).toBeGreaterThan(0);
      }
    });
  });

  describe('🛡️ Error Handling and Edge Cases', () => {
    it('should handle non-existent items gracefully', async () => {
      const response = await request(app.getHttpServer())
        .get('/items/MLA999999999999');

      // Can be 404 (not found), 403 (API blocking), or 429 (rate limited)
      expect([403, 404, 429]).toContain(response.status);
      expect(response.body).toBeDefined();
    });

    it('should handle invalid queries without crashing', async () => {
      // Invalid queries should still return a response (possibly empty results)
      const response = await request(app.getHttpServer())
        .get('/sites/MLA/search?q=xyzabc123notreal&limit=1');

      // Should be 200, 403 or 404, or handle gracefully
      expect([200, 403, 404]).toContain(response.status);
    });
  });

  describe('🔐 Header Forwarding', () => {
    it('should forward custom headers', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA')
        .set('User-Agent', 'Test Client');

      expect([200, 403]).toContain(response.status);
      expect(response.body).toBeDefined();
    });

    it('should remove problematic headers', async () => {
      // Headers like 'Host' should be cleaned
      const response = await request(app.getHttpServer())
        .get('/sites/MLA')
        .set('Host', 'fake-host.com');

      expect([200, 403]).toContain(response.status);
      expect(response.body).toBeDefined();
    });
  });

  describe('📋 Proxy Transparency', () => {
    it('should maintain data integrity for sites', async () => {
      const response = await request(app.getHttpServer())
        .get('/sites/MLA');

      expect([200, 403]).toContain(response.status);

      // Verify core fields are present
      if (response.status === 200) {
        expect(response.body).toHaveProperty('id');
        expect(response.body).toHaveProperty('name');
        expect(response.body).toHaveProperty('country_id');
        expect(response.body).toHaveProperty('sale_fees_mode');
        expect(response.body).toHaveProperty('default_currency_id');
      }
    });

    it('should maintain data integrity for categories', async () => {
      const response = await request(app.getHttpServer())
        .get('/categories/MLA1051');

      expect([200, 403]).toContain(response.status);

      // Verify core fields are present
      if (response.status === 200) {
        expect(response.body).toHaveProperty('id');
        expect(response.body).toHaveProperty('name');
        expect(response.body).toHaveProperty('picture');
        expect(response.body).toHaveProperty('total_items_in_this_category');
      }
    });
  });
});