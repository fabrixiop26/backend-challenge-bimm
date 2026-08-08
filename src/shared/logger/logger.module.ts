import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { WinstonModule } from 'nest-winston';
import { format, transports } from 'winston';
import os from 'node:os';
import packageJson from '@/../package.json';

@Global()
@Module({
  imports: [
    WinstonModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => {
        const logLevel = config.getOrThrow<string>('app.logLevel');
        const appName = config.get<string>('app.name', packageJson.name);
        return {
          defaultMeta: {
            pid: process.pid,
            hostname: os.hostname(),
            version: packageJson.version,
            app: appName,
          },
          level: logLevel,
          format: format.combine(
            format.errors({ stack: true }),
            format.timestamp(),
            format.json(),
            format.metadata(),
          ),
          transports: [new transports.Console()],
        };
      },
      inject: [ConfigService],
    }),
  ],
})
export class LoggerModule {}
