import { validate } from './env.validation';

const validEnv = {
  APP_NAME: 'api',
  APP_PORT: 3000,
  DATABASE_PATH: './db/app.sqlite',
  LOG_LEVEL: 'info',
  INGESTION_API_URL: 'https://localhost:8000/api',
  REDIS_HOST: 'localhost',
  REDIS_PORT: 6379,
};

describe('env.validation', () => {
  it('returns the validated config for a valid environment', () => {
    const result = validate(validEnv);

    expect(result.APP_PORT).toBe(3000);
    expect(result.LOG_LEVEL).toBe('info');
    expect(result.RECORDS_TO_PROCESS).toBeUndefined();
  });

  it('throws when a required variable is missing', () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { APP_PORT: _, ...incomplete } = validEnv;

    expect(() => validate(incomplete)).toThrow();
  });

  it('throws when a variable has an invalid value', () => {
    expect(() => validate({ ...validEnv, LOG_LEVEL: 'loud' })).toThrow();
    expect(() => validate({ ...validEnv, APP_PORT: 'not-a-number' })).toThrow();
  });
});
