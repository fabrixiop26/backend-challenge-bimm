import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  type IMakeRepository,
  MAKE_REPOSITORY,
} from '@/vehicules/domain/ports/make-repository.port';
import {
  VEHICLE_DATA_SOURCE,
  type IVehicleDataSource,
} from '@/vehicules/domain/ports/vehicle-data-source.port';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { plainToInstance } from 'class-transformer';
import {
  PersistenceError,
  TransformationError,
} from '@/vehicules/domain/errors';
import { XMLMake } from '@/vehicules/infrastructure/transform/xml';
import { VEHICLES_QUEUE_NAME } from '@/vehicules/constants/queues';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class IngestVehicleDataService {
  private readonly logger = new Logger(IngestVehicleDataService.name);

  constructor(
    @Inject(VEHICLE_DATA_SOURCE)
    private readonly vehicleDataSource: IVehicleDataSource,
    @Inject(MAKE_REPOSITORY) private readonly repository: IMakeRepository,
    @InjectQueue(VEHICLES_QUEUE_NAME) private readonly queue: Queue,
    private readonly configService: ConfigService,
  ) {}
  async start() {
    this.logger.log('Starting vehicle data ingestion');

    const limit = this.configService.getOrThrow<number>(
      'ingestion.recordsToProcess',
    );

    const makes = await this.vehicleDataSource.fetchAllMakes();

    let domainEntities: XMLMake[];
    try {
      const recordsToProcess = limit === 0 ? makes : makes.splice(0, limit);
      domainEntities = plainToInstance(XMLMake, recordsToProcess, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      const err = new TransformationError('Failed to transform makes', {
        cause: error,
        context: { makeCount: makes.length },
      });
      this.logger.error(err, err.stack, IngestVehicleDataService.name);
      throw err;
    }

    try {
      await this.repository.saveAll(domainEntities);
    } catch (error: unknown) {
      const err = new PersistenceError('Failed to persist makes', {
        cause: error,
        context: { makeCount: domainEntities.length },
      });
      this.logger.error(err, err.stack, IngestVehicleDataService.name);
      throw err;
    }

    const jobs: Parameters<typeof this.queue.addBulk>[0] = domainEntities.map(
      (make) => ({
        data: make,
        name: 'process-item',
        opts: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 3000 },
          // I don't want duplicate jobs and would like to re run this as well
          jobId: `vehicles-for-make-${make.makeId}`,
          removeOnComplete: true,
          removeOnFail: true,
        },
      }),
    );

    try {
      await this.queue.addBulk(jobs);
    } catch (error: unknown) {
      this.logger.error(
        {
          message: 'Failed to enqueue vehicle data jobs',
          jobCount: jobs.length,
          error,
        },
        undefined,
        IngestVehicleDataService.name,
      );
      throw error;
    }

    this.logger.log(`Vehicle data ingestion finished`);
  }
}
