import {
  All,
  Controller,
  Req,
  Res,
  Logger,
  HttpException,
  UseGuards,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiHeader,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { ProxyService } from './proxy.service';
import { RateLimitGuard } from '../rate-limiter/rate-limit/rate-limit.guard';

@ApiTags('proxy')
@Controller()
@UseGuards(RateLimitGuard)
export class ProxyController {
  private readonly logger = new Logger(ProxyController.name);

  constructor(private readonly proxyService: ProxyService) {}

  // Common decorators for all endpoints
  private commonResponses() {
    return [
      ApiResponse({
        status: 429,
        description: 'Rate limit exceeded',
        headers: {
          'Retry-After': {
            description: 'Seconds to wait before retrying',
            schema: { type: 'integer' },
          },
        },
      }),
      ApiResponse({
        status: 502,
        description: 'Error connecting to target API',
      }),
      ApiResponse({
        status: 504,
        description: 'Request timeout',
      }),
      ApiHeader({
        name: 'X-RateLimit-Remaining',
        description: 'Number of requests remaining',
        required: false,
      }),
      ApiHeader({
        name: 'X-RateLimit-Reset',
        description: 'Unix timestamp when rate limit resets',
        required: false,
      }),
    ];
  }

  // Documented endpoints for Swagger UI testing
  @Get('sites/:siteId')
  @ApiOperation({
    summary: 'Get site information',
    description: 'Retrieve information about a MercadoLibre site (country). Rate limit: 1000 req/min per IP',
  })
  @ApiParam({
    name: 'siteId',
    description: 'Site ID (e.g., MLA for Argentina, MLB for Brazil, MLM for Mexico)',
    example: 'MLA',
  })
  @ApiResponse({
    status: 200,
    description: 'Site information',
    content: {
      'application/json': {
        example: {
          id: 'MLA',
          name: 'Argentina',
          country_id: 'AR',
          default_currency_id: 'ARS',
        },
      },
    },
  })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  @ApiResponse({ status: 502, description: 'Error connecting to target API' })
  @ApiResponse({ status: 504, description: 'Request timeout' })
  async getSite(@Req() req: Request, @Res() res: Response) {
    return this.proxyRequest(req, res);
  }

  @Get('categories/:categoryId')
  @ApiOperation({
    summary: 'Get category information',
    description: 'Retrieve information about a specific category. Rate limit: 10,000 req/min globally (shared across all IPs)',
  })
  @ApiParam({
    name: 'categoryId',
    description: 'Category ID',
    example: 'MLA1055',
  })
  @ApiResponse({
    status: 200,
    description: 'Category information',
    content: {
      'application/json': {
        example: {
          id: 'MLA1055',
          name: 'Celulares y Teléfonos',
          path_from_root: [],
        },
      },
    },
  })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  @ApiResponse({ status: 502, description: 'Error connecting to target API' })
  @ApiResponse({ status: 504, description: 'Request timeout' })
  async getCategory(@Req() req: Request, @Res() res: Response) {
    return this.proxyRequest(req, res);
  }

  @Get('items/:itemId')
  @ApiOperation({
    summary: 'Get item information (STRICT LIMIT)',
    description: 'Retrieve information about a specific item. ⚠️ Rate limit: 10 req/min per IP (most restrictive)',
  })
  @ApiParam({
    name: 'itemId',
    description: 'Item ID',
    example: 'MLA810645375',
  })
  @ApiResponse({
    status: 200,
    description: 'Item information',
    content: {
      'application/json': {
        example: {
          id: 'MLA810645375',
          title: 'Samsung Galaxy S21',
          price: 89999,
          currency_id: 'ARS',
          available_quantity: 10,
        },
      },
    },
  })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded (only 10 requests per minute per IP)' })
  @ApiResponse({ status: 502, description: 'Error connecting to target API' })
  @ApiResponse({ status: 504, description: 'Request timeout' })
  async getItem(@Req() req: Request, @Res() res: Response) {
    return this.proxyRequest(req, res);
  }

  @Get('sites/:siteId/search')
  @ApiOperation({
    summary: 'Search items in a site',
    description: 'Search for items in a specific site. Rate limit: 1000 req/min per IP',
  })
  @ApiParam({
    name: 'siteId',
    description: 'Site ID',
    example: 'MLA',
  })
  @ApiQuery({
    name: 'q',
    description: 'Search query',
    example: 'iphone 13',
    required: false,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Number of results',
    example: 10,
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: 'Search results',
    content: {
      'application/json': {
        example: {
          results: [
            {
              id: 'MLA123',
              title: 'iPhone 13',
              price: 150000,
            },
          ],
          paging: {
            total: 1000,
            offset: 0,
            limit: 10,
          },
        },
      },
    },
  })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  @ApiResponse({ status: 502, description: 'Error connecting to target API' })
  @ApiResponse({ status: 504, description: 'Request timeout' })
  async searchItems(@Req() req: Request, @Res() res: Response) {
    return this.proxyRequest(req, res);
  }

  @Get('users/:userId')
  @ApiOperation({
    summary: 'Get user information',
    description: 'Retrieve information about a specific user. Rate limit: 1000 req/min per IP',
  })
  @ApiParam({
    name: 'userId',
    description: 'User ID',
    example: '179571326',
  })
  @ApiResponse({
    status: 200,
    description: 'User information',
    content: {
      'application/json': {
        example: {
          id: 179571326,
          nickname: 'EXAMPLE_USER',
          registration_date: '2015-01-01T00:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  @ApiResponse({ status: 502, description: 'Error connecting to target API' })
  @ApiResponse({ status: 504, description: 'Request timeout' })
  async getUser(@Req() req: Request, @Res() res: Response) {
    return this.proxyRequest(req, res);
  }

  // Catch-all route (must be last)
  @All('*')
  @ApiOperation({
    summary: 'Proxy any other request to MercadoLibre API',
    description: `
Forward any HTTP request to the MercadoLibre API transparently.
All query parameters, headers, and body are forwarded to the target API.

**Note:** For easier testing in Swagger, use the specific endpoints above.
For custom paths, use curl or other HTTP clients directly.

**Examples:**
- GET /sites/MLA
- GET /categories/MLA1055
- GET /items/MLA123456789
- GET /items?ids=MLA1,MLA2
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
      // Extract request information
      const method = req.method;
      const path = req.url;
      const headers = req.headers;
      const body = req.body;
      const query = req.query;

      this.logger.log(`${method} ${path}`);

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
