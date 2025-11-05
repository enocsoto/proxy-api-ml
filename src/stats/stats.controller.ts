import { Controller, Get, Post, HttpCode } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { StatsService } from './stats.service';
import { StatsData } from './interfaces/stats.interface';

@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get proxy statistics',
    description: `
Returns comprehensive statistics about the proxy usage:
- Total requests processed
- Total requests rate limited
- Top 10 most requested paths
- Top 10 IPs by request count
- Server uptime

This endpoint is useful for monitoring and analytics.
    `,
  })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    content: {
      'application/json': {
        example: {
          totalRequests: 15234,
          rateLimitedRequests: 142,
          topPaths: [
            { path: '/sites/MLA', count: 5432 },
            { path: '/items/MLA123', count: 3210 },
          ],
          topIps: [
            { ip: '192.168.1.1', count: 2341 },
            { ip: '10.0.0.5', count: 1876 },
          ],
          uptime: 3600,
          timestamp: '2025-11-01T10:30:00.000Z',
        },
      },
    },
  })
  async getStats(): Promise<StatsData> {
    return this.statsService.getStats();
  }

  @Post('reset')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Reset all statistics',
    description: 'Clears all statistics counters and resets uptime. Use with caution.',
  })
  @ApiResponse({
    status: 204,
    description: 'Statistics reset successfully',
  })
  async resetStats(): Promise<void> {
    await this.statsService.resetStats();
  }
}
