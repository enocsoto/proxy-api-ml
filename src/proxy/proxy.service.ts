import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { AxiosError, AxiosResponse } from 'axios';
import { catchError, firstValueFrom } from 'rxjs';

export interface ProxyResponse {
  status: number;
  headers: Record<string, string>;
  data: any;
}

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl =
      this.configService.get<string>('targetApi.baseUrl') ||
      'https://api.mercadolibre.com';
    this.timeout = this.configService.get<number>('targetApi.timeout') || 30000;
  }

  async forwardRequest(
    method: string,
    path: string,
    headers: Record<string, any>,
    body?: any,
    query?: Record<string, any>,
  ): Promise<ProxyResponse> {
    // Construct full URL
    const fullUrl = `${this.baseUrl}${path}`;

    // Clean problematic headers
    const cleanHeaders = this.cleanHeaders(headers);

    this.logger.debug(`Forwarding ${method} ${fullUrl}`);

    try {
      const response = await firstValueFrom(
        this.httpService
          .request({
            method,
            url: fullUrl,
            headers: cleanHeaders,
            data: body,
            params: query,
            timeout: this.timeout,
            validateStatus: () => true, // Accept all status codes
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(
                `Error forwarding request: ${error.message}`,
                error.stack,
              );
              throw error;
            }),
          ),
      );

      return {
        status: response.status,
        headers: this.extractHeaders(response),
        data: response.data,
      };
    } catch (error) {
      if (error.code === 'ECONNABORTED') {
        this.logger.error('Request timeout');
        return {
          status: 504,
          headers: { 'content-type': 'application/json' },
          data: { error: 'Gateway Timeout', message: 'Request timeout' },
        };
      }

      this.logger.error('Network error', error);
      return {
        status: 502,
        headers: { 'content-type': 'application/json' },
        data: {
          error: 'Bad Gateway',
          message: 'Error connecting to target API',
        },
      };
    }
  }

  private cleanHeaders(headers: Record<string, any>): Record<string, any> {
    const headersToRemove = [
      'host',
      'connection',
      'content-length',
      'transfer-encoding',
    ];

    const cleaned = { ...headers };
    headersToRemove.forEach((header) => {
      delete cleaned[header];
      delete cleaned[header.toLowerCase()];
    });

    return cleaned;
  }

  private extractHeaders(response: AxiosResponse): Record<string, string> {
    const headers: Record<string, string> = {};
    
    // Headers that should not be forwarded to avoid conflicts
    const headersToSkip = [
      'content-length',
      'transfer-encoding',
      'connection',
      'keep-alive',
      'host',
      'upgrade',
      'proxy-connection',
      'proxy-authenticate',
      'proxy-authorization',
      'te',
      'trailers',
    ];

    if (response.headers) {
      Object.entries(response.headers).forEach(([key, value]) => {
        const lowerKey = key.toLowerCase();
        
        // Skip problematic headers
        if (headersToSkip.includes(lowerKey)) {
          return;
        }
        
        if (typeof value === 'string') {
          headers[key] = value;
        } else if (Array.isArray(value)) {
          headers[key] = value.join(', ');
        }
      });
    }

    return headers;
  }
}
