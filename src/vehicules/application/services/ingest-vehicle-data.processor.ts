import { VEHICLES_QUEUE_NAME } from '@/vehicules/constants/queues';
import { Make } from '@/vehicules/domain/entities/make';
import {
  type IVehicleDataSource,
  VEHICLE_DATA_SOURCE,
} from '@/vehicules/domain/ports/vehicle-data-source.port';
import {
  VEHICLE_TYPE_REPOSITORY,
  type IVehicleTypeRepository,
} from '@/vehicules/domain/ports/vehicle-type-repository.port';
import { XMLVehicleType } from '@/vehicules/infrastructure/transform/xml';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';
import { Job } from 'bullmq';
import { plainToInstance } from 'class-transformer';

@Processor(VEHICLES_QUEUE_NAME, {
  concurrency: 5,
  limiter: { duration: 1000, max: 5 },
})
export class IngestVehicleDataProcessor extends WorkerHost {
  constructor(
    @Inject(VEHICLE_DATA_SOURCE)
    private readonly vehicleDataSource: IVehicleDataSource,
    @Inject(VEHICLE_TYPE_REPOSITORY)
    private readonly vehicleTypeRepository: IVehicleTypeRepository,
  ) {
    super();
  }

  async process(job: Job<Make, any, string>) {
    const data = job.data;
    const vehicleTypes = await this.vehicleDataSource.fetchVehicleTypesForMake(
      data.makeId,
    );
    const entities = plainToInstance(XMLVehicleType, vehicleTypes, {
      excludeExtraneousValues: true,
    });
    await this.vehicleTypeRepository.saveAll(
      entities.map((e) => ({ ...e, makeId: data.makeId })),
    );
  }
}
