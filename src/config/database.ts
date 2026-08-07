import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { dataSourceOptions } from 'db/datasource';

export default registerAs('database', (): TypeOrmModuleOptions => ({
  ...dataSourceOptions,
  autoLoadEntities: true,
}));
