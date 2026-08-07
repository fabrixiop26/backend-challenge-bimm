import { TypeOrmModule } from '@nestjs/typeorm';
import { MakeEntity } from './infrastructure/persistence/typeorm/make.entity';
import { VehicleTypeEntity } from './infrastructure/persistence/typeorm/vehicle-type.entity';
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { VehicleDataSource } from './infrastructure/http/vehicle-data-source';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([MakeEntity, VehicleTypeEntity]),
  ],
  providers: [VehicleDataSource],
})
export class VehiculesModule {}
