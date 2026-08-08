import { plainToInstance } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsOptional()
  @IsString()
  APP_NAME!: string;
  @IsNotEmpty()
  @IsNumber()
  APP_PORT!: number;
  @IsNotEmpty()
  @IsString()
  DATABASE_PATH!: string;
  @IsNotEmpty()
  @IsEnum(['error', 'warn', 'info', 'debug', 'verbose'])
  LOG_LEVEL!: string;
  @IsNotEmpty()
  @IsString()
  INGESTION_API_URL!: string;
  @IsNotEmpty()
  @IsString()
  REDIS_HOST!: string;
  @IsNotEmpty()
  @IsNumber()
  REDIS_PORT!: number;
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  RECORDS_TO_PROCESS!: number;
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return validatedConfig;
}
