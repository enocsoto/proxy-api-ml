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
    examples: {
      Argentina: { value: 'MLA', description: 'Argentina' },
      Brasil: { value: 'MLB', description: 'Brasil' },
      Mexico: { value: 'MLM', description: 'México' },
      Chile: { value: 'MLC', description: 'Chile' },
      Colombia: { value: 'MCO', description: 'Colombia' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Site information with all categories and payment methods',
    content: {
      'application/json': {
        example: {
          id: 'MLA',
          name: 'Argentina',
          country_id: 'AR',
          sale_fees_mode: 'not_free',
          mercadopago_version: 3,
          default_currency_id: 'ARS',
          immediate_payment: 'optional',
          currencies: [
            { id: 'ARS', symbol: '$' },
            { id: 'USD', symbol: 'US$' },
          ],
          categories: [
            { id: 'MLA5725', name: 'Accesorios para Vehículos' },
            { id: 'MLA1051', name: 'Celulares y Teléfonos' },
            { id: 'MLA1648', name: 'Computación' },
            { id: 'MLA1144', name: 'Consolas y Videojuegos' },
            { id: 'MLA1000', name: 'Electrónica, Audio y Video' },
          ],
          channels: ['marketplace', 'mshops', 'private'],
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
    description: 'Category ID from MercadoLibre Argentina',
    example: 'MLA1051',
    examples: {
      Celulares: { value: 'MLA1051', description: 'Celulares y Teléfonos' },
      Computacion: { value: 'MLA1648', description: 'Computación' },
      Videojuegos: { value: 'MLA1144', description: 'Consolas y Videojuegos' },
      Electronica: { value: 'MLA1000', description: 'Electrónica, Audio y Video' },
      Vehiculos: { value: 'MLA5725', description: 'Accesorios para Vehículos' },
      Electrodomesticos: { value: 'MLA5726', description: 'Electrodomésticos y Aires Ac.' },
      Hogar: { value: 'MLA1574', description: 'Hogar, Muebles y Jardín' },
      Deportes: { value: 'MLA1276', description: 'Deportes y Fitness' },
      Ropa: { value: 'MLA1430', description: 'Ropa y Accesorios' },
      Belleza: { value: 'MLA1246', description: 'Belleza y Cuidado Personal' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Category information with subcategories',
    content: {
      'application/json': {
        example: {
          id: 'MLA1051',
          name: 'Celulares y Teléfonos',
          picture: 'https://http2.mlstatic.com/...',
          permalink: 'https://www.mercadolibre.com.ar/c/MLA1051',
          total_items_in_this_category: 50000,
          path_from_root: [
            { id: 'MLA1051', name: 'Celulares y Teléfonos' },
          ],
          children_categories: [
            { id: 'MLA1055', name: 'Celulares y Smartphones', total_items_in_this_category: 40000 },
            { id: 'MLA4543', name: 'Accesorios para Celulares', total_items_in_this_category: 8000 },
          ],
          attribute_types: 'attributes',
          settings: {
            catalog_domain: 'MLA-CELLPHONES',
            coverage_areas: 'not_allowed',
          },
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
    examples: {
      Argentina: { value: 'MLA', description: 'Argentina' },
      Brasil: { value: 'MLB', description: 'Brasil' },
      Mexico: { value: 'MLM', description: 'México' },
    },
  })
  @ApiQuery({
    name: 'q',
    description: 'Search query',
    example: 'samsung galaxy',
    required: false,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Number of results',
    example: 10,
    required: false,
  })
  @ApiQuery({
    name: 'category',
    description: 'Filter by category ID',
    example: 'MLA1051',
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: 'Search results with items',
    content: {
      'application/json': {
        example: {
          site_id: 'MLA',
          country_default_time_zone: 'GMT-03:00',
          query: 'samsung galaxy',
          paging: {
            total: 5000,
            primary_results: 1000,
            offset: 0,
            limit: 10,
          },
          results: [
            {
              id: 'MLA123456789',
              title: 'Samsung Galaxy S24 Ultra 256gb',
              price: 1299999,
              currency_id: 'ARS',
              available_quantity: 1,
              sold_quantity: 150,
              condition: 'new',
              thumbnail: 'http://http2.mlstatic.com/D_...',
              permalink: 'https://www.mercadolibre.com.ar/...',
            },
          ],
          secondary_results: [],
          related_results: [],
          available_filters: [
            { id: 'category', name: 'Categorías', type: 'text' },
            { id: 'state', name: 'Ubicación', type: 'text' },
          ],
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

  // Catch-all route (must be last)
  @All('*')
  @ApiOperation({
    summary: 'Proxy any other request to MercadoLibre API',
    description: `
Forward any HTTP request to the MercadoLibre API transparently.
All query parameters, headers, and body are forwarded to the target API.

**Note:** For easier testing in Swagger, use the specific endpoints above.
For custom paths not covered by the documented endpoints, use curl or other HTTP clients directly.

**Examples of other endpoints:**
- GET /users/179571326 - User information
- GET /items?ids=MLA1,MLA2,MLA3 - Multiple items
- GET /currencies - List of currencies
- GET /sites/MLA/listing_types - Listing types
- GET /items/MLA123/descriptions - Item description
- POST /items/validate - Validate item data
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
