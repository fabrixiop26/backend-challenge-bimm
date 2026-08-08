import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { validate } from './config/env.validation';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from './shared/logger/logger.module';
import { AppConfig, DatabaseConfig, IngestionConfig } from './config';
import { VehiculesModule } from './vehicules/vehicules.module';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV}`,
      validate,
      load: [DatabaseConfig, AppConfig, IngestionConfig],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        return configService.getOrThrow('database');
      },
      inject: [ConfigService],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        return {
          connection: {
            host: configService.getOrThrow<string>('ingestion.redisHost'),
            port: configService.getOrThrow<number>('ingestion.redisPort'),
          },
        };
      },
      inject: [ConfigService],
    }),
    LoggerModule,
    VehiculesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
