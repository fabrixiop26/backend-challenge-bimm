import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { validate } from './config/env.validation';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from './shared/logger/logger.module';
import { AppConfig, DatabaseConfig, IngestionConfig } from './config';
import { VehiculesModule } from './vehicules/vehicules.module';
import { BullModule } from '@nestjs/bullmq';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'node:path';
import { DataloaderModule } from '@strv/nestjs-dataloader';
import { LoggingPlugin } from './shared/graphql-logger.plugin';
import { HttpLoggerMiddleware } from './shared/http-logger.middleware';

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
            enableOfflineQueue: false,
          },
        };
      },
      inject: [ConfigService],
    }),
    GraphQLModule.forRootAsync({
      driver: ApolloDriver,
      imports: [ConfigModule],
      useFactory: (configService: ConfigService): ApolloDriverConfig => {
        return {
          introspection:
            configService.getOrThrow<string>('app.env') === 'development',
          sortSchema: true,
          debug: configService.getOrThrow<string>('app.env') === 'development',
          graphiql:
            configService.getOrThrow<string>('app.env') === 'development',
          autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
        };
      },
      inject: [ConfigService],
    }),
    DataloaderModule.forRoot(),
    LoggerModule,
    VehiculesModule,
  ],
  controllers: [AppController],
  providers: [AppService, LoggingPlugin],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(HttpLoggerMiddleware).forRoutes('*');
  }
}
