export default () => ({
  server: {
    port: parseInt(process.env.PORT || '8080', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  targetApi: {
    baseUrl: process.env.TARGET_API_BASE_URL || 'https://api.mercadolibre.com',
    timeout: parseInt(process.env.TARGET_API_TIMEOUT || '30000', 10),
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },
  rateLimit: {
    ip: {
      points: parseInt(process.env.RATE_LIMIT_IP_POINTS || '1000', 10),
      duration: parseInt(process.env.RATE_LIMIT_IP_DURATION || '60', 10),
    },
    categories: {
      points: parseInt(process.env.RATE_LIMIT_CATEGORIES_POINTS || '10000', 10),
      duration: parseInt(process.env.RATE_LIMIT_CATEGORIES_DURATION || '60', 10),
    },
    items: {
      points: parseInt(process.env.RATE_LIMIT_ITEMS_POINTS || '10', 10),
      duration: parseInt(process.env.RATE_LIMIT_ITEMS_DURATION || '60', 10),
    },
  },
});
