import {
  All,
  Controller,
  Req,
  Res,
  Logger,
  HttpException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ProxyService } from './proxy.service';

@Controller()
export class ProxyController {
  private readonly logger = new Logger(ProxyController.name);

  constructor(private readonly proxyService: ProxyService) {}

  @All('*')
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
