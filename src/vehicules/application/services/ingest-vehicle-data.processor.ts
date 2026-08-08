import { VEHICLES_QUEUE_NAME } from '@/vehicules/constants/queues';
import { TransformationError } from '@/vehicules/domain/errors';
import { Make } from '@/vehicules/domain/entities/make';
import {
  type IVehicleDataSource,
  RawVehicleType,
  VEHICLE_DATA_SOURCE,
} from '@/vehicules/domain/ports/vehicle-data-source.port';
import {
  VEHICLE_TYPE_REPOSITORY,
  type IVehicleTypeRepository,
} from '@/vehicules/domain/ports/vehicle-type-repository.port';
import { XMLVehicleType } from '@/vehicules/infrastructure/transform/xml';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { plainToInstance } from 'class-transformer';

// Couldn't find any docs about rate limits or errors so let's be conservative here
@Processor(VEHICLES_QUEUE_NAME, {
  concurrency: 5,
  limiter: { duration: 1000, max: 5 },
})
export class IngestVehicleDataProcessor extends WorkerHost {
  private readonly logger = new Logger(IngestVehicleDataProcessor.name);

  constructor(
    @Inject(VEHICLE_DATA_SOURCE)
    private readonly vehicleDataSource: IVehicleDataSource,
    @Inject(VEHICLE_TYPE_REPOSITORY)
    private readonly vehicleTypeRepository: IVehicleTypeRepository,
  ) {
    super();
  }

  async process(job: Job<Make, any, string>) {
    const { makeId } = job.data;
    try {
      const vehicleTypes =
        await this.vehicleDataSource.fetchVehicleTypesForMake(makeId);
      const entities = this.transformVehicleTypes(vehicleTypes, makeId);
      await this.vehicleTypeRepository.saveAll(
        entities.map((e) => ({ ...e, makeId })),
      );
      this.logger.log(
        `Ingested ${entities.length} vehicle types for make ${makeId}`,
      );
    } catch (error: unknown) {
      this.logger.error(
        {
          message: 'Vehicle data job failed',
          makeId,
          jobId: job.id,
          attemptsMade: job.attemptsMade,
          error,
        },
        undefined,
        IngestVehicleDataProcessor.name,
      );
      throw error;
    }
  }

  private transformVehicleTypes(
    vehicleTypes: RawVehicleType[],
    makeId: number,
  ): XMLVehicleType[] {
    try {
      return plainToInstance(XMLVehicleType, vehicleTypes, {
        excludeExtraneousValues: true,
      });
    } catch (error: unknown) {
      const err = new TransformationError('Failed to transform vehicle types', {
        cause: error,
        context: { makeId },
      });
      this.logger.error(err, err.stack, IngestVehicleDataProcessor.name);
      throw err;
    }
  }
}
