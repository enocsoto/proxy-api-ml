import { Module } from '@nestjs/common';
import { RateLimiterService } from './rate-limiter.service';
import { RateLimitGuard } from './rate-limit/rate-limit.guard';
import { StatsModule } from '../stats/stats.module';

@Module({
  imports: [StatsModule],
  providers: [RateLimiterService, RateLimitGuard],
  exports: [RateLimiterService, RateLimitGuard],
})
export class RateLimiterModule {}
