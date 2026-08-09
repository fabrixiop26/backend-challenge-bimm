import { TypeOrmModule } from '@nestjs/typeorm';
import { MakeEntity } from './infrastructure/persistence/typeorm/make.entity';
import { VehicleTypeEntity } from './infrastructure/persistence/typeorm/vehicle-type.entity';
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { VehicleDataSource } from './infrastructure/http/vehicle-data-source';
import { BullModule } from '@nestjs/bullmq';
import { VEHICLE_DATA_SOURCE } from './domain/ports/vehicle-data-source.port';
import { MAKE_REPOSITORY } from './domain/ports/make-repository.port';
import { MakeRepository } from './infrastructure/persistence/typeorm/make.repository';
import { IngestVehicleDataService } from './application/services/ingest-vehicle-data.service';
import { VEHICLE_TYPE_REPOSITORY } from './domain/ports/vehicle-type-repository.port';
import { VehicleTypeRepository } from './infrastructure/persistence/typeorm/vehicle-type.repository';
import { IngestVehicleDataProcessor } from './application/services/ingest-vehicle-data.processor';
import { INGESTION_QUEUE_NAME, VEHICLES_QUEUE_NAME } from './constants/queues';
import { MakeVehicleTypeLoaderFactory } from './infrastructure/gql/make-vehicle-type.loader';
import { MakeResolver } from './infrastructure/gql/make.resolver';
import { VehicleIngestionController } from './infrastructure/http/vehicle-ingestion.controller';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { IngestVehicleJobProducer } from './application/services/ingest-vehicle-data.producer';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        return {
          timeout: 5_000,
          baseURL: configService.getOrThrow('ingestion.apiUrl'),
        };
      },
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([MakeEntity, VehicleTypeEntity]),
    BullModule.registerQueue(
      { name: VEHICLES_QUEUE_NAME },
      { name: INGESTION_QUEUE_NAME },
    ),
    BullBoardModule.forFeature(
      {
        name: VEHICLES_QUEUE_NAME,
        adapter: BullMQAdapter,
      },
      { name: INGESTION_QUEUE_NAME, adapter: BullMQAdapter },
    ),
  ],
  controllers: [VehicleIngestionController],
  providers: [
    { provide: VEHICLE_DATA_SOURCE, useClass: VehicleDataSource },
    { provide: VEHICLE_TYPE_REPOSITORY, useClass: VehicleTypeRepository },
    { provide: MAKE_REPOSITORY, useClass: MakeRepository },
    IngestVehicleDataService,
    IngestVehicleDataProcessor,
    IngestVehicleJobProducer,
    MakeVehicleTypeLoaderFactory,
    MakeResolver,
  ],
})
export class VehiculesModule {}
