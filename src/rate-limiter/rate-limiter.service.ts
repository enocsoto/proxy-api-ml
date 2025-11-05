import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RateLimiterRedis } from 'rate-limiter-flexible';
import Redis from 'ioredis';
import { RateLimitResult } from './interfaces/rate-limit.interface';

@Injectable()
export class RateLimiterService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RateLimiterService.name);
  private redisClient: Redis;
  private ipLimiter: RateLimiterRedis;
  private categoriesLimiter: RateLimiterRedis;
  private itemsLimiter: RateLimiterRedis;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    // Initialize Redis client
    const redisConfig = this.configService.get('redis');
    this.redisClient = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password || undefined,
      db: redisConfig.db,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    this.redisClient.on('connect', () => {
      this.logger.log('✅ Connected to Redis');
    });

    this.redisClient.on('error', (err) => {
      this.logger.error('❌ Redis connection error:', err);
    });

    // Wait for Redis to be ready
    await new Promise((resolve) => {
      if (this.redisClient.status === 'ready') {
        resolve(true);
      } else {
        this.redisClient.once('ready', resolve);
      }
    });

    // Initialize rate limiters
    const rateLimitConfig = this.configService.get('rateLimit');

    // 1. IP Limiter: 1000 req/min per IP
    this.ipLimiter = new RateLimiterRedis({
      storeClient: this.redisClient,
      keyPrefix: 'rl:ip',
      points: rateLimitConfig.ip.points,
      duration: rateLimitConfig.ip.duration,
    });

    // 2. Categories Limiter: 10000 req/min for /categories/*
    this.categoriesLimiter = new RateLimiterRedis({
      storeClient: this.redisClient,
      keyPrefix: 'rl:categories',
      points: rateLimitConfig.categories.points,
      duration: rateLimitConfig.categories.duration,
    });

    // 3. Items Limiter: 10 req/min per IP for /items/*
    this.itemsLimiter = new RateLimiterRedis({
      storeClient: this.redisClient,
      keyPrefix: 'rl:items',
      points: rateLimitConfig.items.points,
      duration: rateLimitConfig.items.duration,
    });

    this.logger.log('✅ Rate limiters initialized');
  }

  async checkLimit(ip: string, path: string): Promise<RateLimitResult> {
    try {
      // Check IP rate limit (always applies)
      try {
        const ipResult = await this.ipLimiter.consume(ip, 1);
        this.logger.debug(
          `IP ${ip}: ${ipResult.remainingPoints}/${this.configService.get('rateLimit.ip.points')} remaining`,
        );
      } catch (rateLimitError) {
        this.logger.warn(`IP rate limit exceeded for ${ip}`);
        return {
          allowed: false,
          remaining: 0,
          resetTime: new Date(Date.now() + rateLimitError.msBeforeNext),
          retryAfter: Math.ceil(rateLimitError.msBeforeNext / 1000),
        };
      }

      // Check specific path rate limits (more specific first)
      
      // Combined IP + /items/* limit
      if (path.startsWith('/items')) {
        try {
          const itemsResult = await this.itemsLimiter.consume(`${ip}:items`, 1);
          this.logger.debug(
            `Items ${ip}: ${itemsResult.remainingPoints}/${this.configService.get('rateLimit.items.points')} remaining`,
          );
        } catch (rateLimitError) {
          this.logger.warn(`Items rate limit exceeded for ${ip}`);
          return {
            allowed: false,
            remaining: 0,
            resetTime: new Date(Date.now() + rateLimitError.msBeforeNext),
            retryAfter: Math.ceil(rateLimitError.msBeforeNext / 1000),
          };
        }
      }

      // Categories path limit
      if (path.startsWith('/categories')) {
        try {
          const categoriesResult = await this.categoriesLimiter.consume(
            'categories:global',
            1,
          );
          this.logger.debug(
            `Categories: ${categoriesResult.remainingPoints}/${this.configService.get('rateLimit.categories.points')} remaining`,
          );
        } catch (rateLimitError) {
          this.logger.warn(`Categories rate limit exceeded`);
          return {
            allowed: false,
            remaining: 0,
            resetTime: new Date(Date.now() + rateLimitError.msBeforeNext),
            retryAfter: Math.ceil(rateLimitError.msBeforeNext / 1000),
          };
        }
      }

      // All checks passed
      const remaining = await this.getRemainingPoints(ip, path);
      const resetTime = await this.getResetTime(ip, path);
      
      return {
        allowed: true,
        remaining,
        resetTime,
      };
    } catch (error) {
      this.logger.error('Error checking rate limit', error);
      // Fail-open: allow request if Redis is down
      return { allowed: true };
    }
  }

  private async getRemainingPoints(ip: string, path: string): Promise<number> {
    try {
      const ipPoints = await this.ipLimiter.get(ip);
      return (
        ipPoints?.remainingPoints ||
        this.configService.get<number>('rateLimit.ip.points') ||
        1000
      );
    } catch {
      return this.configService.get<number>('rateLimit.ip.points') || 1000;
    }
  }

  private async getResetTime(ip: string, path: string): Promise<Date> {
    try {
      const ipPoints = await this.ipLimiter.get(ip);
      if (ipPoints?.msBeforeNext) {
        return new Date(Date.now() + ipPoints.msBeforeNext);
      }
      // Default to 1 minute from now (rate limit duration)
      const duration = this.configService.get<number>('rateLimit.ip.duration') || 60;
      return new Date(Date.now() + duration * 1000);
    } catch {
      // Default to 1 minute from now
      const duration = this.configService.get<number>('rateLimit.ip.duration') || 60;
      return new Date(Date.now() + duration * 1000);
    }
  }

  async onModuleDestroy() {
    if (this.redisClient) {
      this.logger.log('Disconnecting from Redis...');
      await this.redisClient.quit();
      this.logger.log('✅ Disconnected from Redis');
    }
  }
}
