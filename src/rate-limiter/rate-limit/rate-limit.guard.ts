import {
  CanActivate,
  ExecutionContext,
  Injectable,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { RateLimiterService } from '../rate-limiter.service';
import { StatsService } from '../../stats/stats.service';

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly logger = new Logger(RateLimitGuard.name);

  constructor(
    private readonly rateLimiterService: RateLimiterService,
    private readonly statsService: StatsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    // Extract IP address (consider x-forwarded-for for proxies)
    const ip =
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      request.ip ||
      request.socket.remoteAddress ||
      'unknown';

    // Extract path
    const path = request.url;

    // Check rate limit
    const result = await this.rateLimiterService.checkLimit(ip, path);

    // Add rate limit headers
    if (result.remaining !== undefined) {
      response.setHeader('X-RateLimit-Remaining', result.remaining.toString());
    }

    if (result.resetTime) {
      response.setHeader(
        'X-RateLimit-Reset',
        Math.floor(result.resetTime.getTime() / 1000).toString(),
      );
    }

    // If rate limit exceeded
    if (!result.allowed) {
      this.logger.warn(`Rate limit exceeded for IP ${ip} on path ${path}`);

      // Register rate limited request in stats
      await this.statsService.incrementRateLimited();

      if (result.retryAfter) {
        response.setHeader('Retry-After', result.retryAfter.toString());
      }

      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: result.retryAfter,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
