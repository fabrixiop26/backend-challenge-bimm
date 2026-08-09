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
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';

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
    BullBoardModule.forRoot({
      route: '/queues',
      adapter: ExpressAdapter, // Or FastifyAdapter from `@bull-board/fastify`
    }),
    GraphQLModule.forRootAsync({
      driver: ApolloDriver,
      imports: [ConfigModule],
      useFactory: (configService: ConfigService): ApolloDriverConfig => {
        return {
          sortSchema: true,
          debug: configService.getOrThrow<string>('app.env') !== 'development',
          // NOTE: This two configs are always enabled to make it easier to test the app.
          // they must not be really exposed in prod without any protection
          introspection: true,
          graphiql: true,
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
