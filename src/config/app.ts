import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  name: process.env.APP_NAME,
  port: parseInt(process.env.APP_PORT!),
  env: process.env.NODE_ENV || 'development',
  logLevel: process.env.LOG_LEVEL,
  ingestionApiUrl: process.env.INGESTION_API_URL,
}));
