import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { WinstonModule } from 'nest-winston';
import { format, transports } from 'winston';
import { utilities } from 'nest-winston';

@Global()
@Module({
  imports: [
    WinstonModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => {
        const logLevel = config.getOrThrow<string>('app.logLevel');
        const isProd = config.getOrThrow<string>('app.env') === 'production';
        const appName = config.getOrThrow<string>('app.name');
        return {
          level: logLevel,
          transports: [
            new transports.Console({
              format: isProd
                ? format.combine(format.timestamp(), format.json())
                : format.combine(
                    format.timestamp(),
                    utilities.format.nestLike(appName, {
                      colors: true,
                      prettyPrint: true,
                    }),
                  ),
            }),
          ],
        };
      },
      inject: [ConfigService],
    }),
  ],
})
export class LoggerModule {}
