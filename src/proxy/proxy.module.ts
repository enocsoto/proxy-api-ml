import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ProxyController } from './proxy.controller';
import { ProxyService } from './proxy.service';
import { RateLimiterModule } from '../rate-limiter/rate-limiter.module';

@Module({
  imports: [HttpModule, RateLimiterModule],
  controllers: [ProxyController],
  providers: [ProxyService],
})
export class ProxyModule {}
