export interface RateLimitRule {
  key: string;
  points: number;
  duration: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining?: number;
  resetTime?: Date;
  retryAfter?: number;
}
