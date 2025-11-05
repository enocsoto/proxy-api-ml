import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Logger,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { StatsService } from '../stats.service';

@Injectable()
export class StatsInterceptor implements NestInterceptor {
  private readonly logger = new Logger(StatsInterceptor.name);

  constructor(private readonly statsService: StatsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    
    // Extract information
    const path = request.url;
    const ip =
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      request.ip ||
      request.socket.remoteAddress ||
      'unknown';

    // Record stats asynchronously (non-blocking)
    setImmediate(async () => {
      try {
        await this.statsService.incrementTotalRequests();
        await this.statsService.recordPath(path);
        await this.statsService.recordIp(ip);
      } catch (error) {
        this.logger.error('Error recording stats', error);
      }
    });

    return next.handle().pipe(
      tap({
        error: (error) => {
          // Record rate limited requests
          if (error?.status === 429 || error?.getStatus?.() === 429) {
            setImmediate(async () => {
              try {
                await this.statsService.incrementRateLimited();
              } catch (err) {
                this.logger.error('Error recording rate limit', err);
              }
            });
          }
        },
      }),
    );
  }
}
