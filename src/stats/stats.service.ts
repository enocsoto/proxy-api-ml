import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { StatsData, PathStat, IpStat } from './interfaces/stats.interface';

@Injectable()
export class StatsService implements OnModuleInit {
  private readonly logger = new Logger(StatsService.name);
  private redisClient: Redis;
  private startTime: Date;

  constructor(private readonly configService: ConfigService) {
    this.startTime = new Date();
  }

  async onModuleInit() {
    const redisConfig = this.configService.get('redis');
    this.redisClient = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password || undefined,
      db: redisConfig.db,
    });

    this.redisClient.on('connect', () => {
      this.logger.log('✅ Stats service connected to Redis');
    });

    this.redisClient.on('error', (err) => {
      this.logger.error('❌ Stats Redis error:', err);
    });
  }

  async incrementTotalRequests(): Promise<void> {
    try {
      await this.redisClient.incr('stats:total:requests');
    } catch (error) {
      this.logger.error('Error incrementing total requests', error);
    }
  }

  async incrementRateLimited(): Promise<void> {
    try {
      await this.redisClient.incr('stats:total:rate_limited');
    } catch (error) {
      this.logger.error('Error incrementing rate limited', error);
    }
  }

  async recordPath(path: string): Promise<void> {
    try {
      // Clean query params for stats
      const cleanPath = path.split('?')[0];
      await this.redisClient.zincrby('stats:top:paths', 1, cleanPath);
    } catch (error) {
      this.logger.error('Error recording path', error);
    }
  }

  async recordIp(ip: string): Promise<void> {
    try {
      await this.redisClient.zincrby('stats:top:ips', 1, ip);
    } catch (error) {
      this.logger.error('Error recording IP', error);
    }
  }

  async getStats(): Promise<StatsData> {
    try {
      // Get total requests
      const totalRequests = parseInt(
        (await this.redisClient.get('stats:total:requests')) || '0',
        10,
      );

      // Get rate limited requests
      const rateLimitedRequests = parseInt(
        (await this.redisClient.get('stats:total:rate_limited')) || '0',
        10,
      );

      // Get top 10 paths (with scores)
      const topPathsRaw = await this.redisClient.zrevrange(
        'stats:top:paths',
        0,
        9,
        'WITHSCORES',
      );
      const topPaths: PathStat[] = [];
      for (let i = 0; i < topPathsRaw.length; i += 2) {
        topPaths.push({
          path: topPathsRaw[i],
          count: parseInt(topPathsRaw[i + 1], 10),
        });
      }

      // Get top 10 IPs (with scores)
      const topIpsRaw = await this.redisClient.zrevrange(
        'stats:top:ips',
        0,
        9,
        'WITHSCORES',
      );
      const topIps: IpStat[] = [];
      for (let i = 0; i < topIpsRaw.length; i += 2) {
        topIps.push({
          ip: topIpsRaw[i],
          count: parseInt(topIpsRaw[i + 1], 10),
        });
      }

      // Calculate uptime in seconds
      const uptime = Math.floor((Date.now() - this.startTime.getTime()) / 1000);

      return {
        totalRequests,
        rateLimitedRequests,
        topPaths,
        topIps,
        uptime,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error('Error getting stats', error);
      return {
        totalRequests: 0,
        rateLimitedRequests: 0,
        topPaths: [],
        topIps: [],
        uptime: 0,
        timestamp: new Date(),
      };
    }
  }

  async resetStats(): Promise<void> {
    try {
      await this.redisClient.del('stats:total:requests');
      await this.redisClient.del('stats:total:rate_limited');
      await this.redisClient.del('stats:top:paths');
      await this.redisClient.del('stats:top:ips');
      this.startTime = new Date();
      this.logger.log('Stats reset successfully');
    } catch (error) {
      this.logger.error('Error resetting stats', error);
    }
  }
}
