import { registerAs } from '@nestjs/config';

export default registerAs('ingestion', () => ({
  apiUrl: process.env.INGESTION_API_URL,
  redisHost: process.env.REDIS_HOST || 'localhost',
  redisPort: parseInt(process.env.REDIS_PORT || '6379', 10),
}));
