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
import { INGESTION_QUEUE_NAME } from '@/vehicules/constants/queues';
import { shuffle } from '@/shared/utils';

@Injectable()
export class IngestVehicleDataService {
  private readonly logger = new Logger(IngestVehicleDataService.name);

  constructor(
    @Inject(VEHICLE_DATA_SOURCE)
    private readonly vehicleDataSource: IVehicleDataSource,
    @Inject(MAKE_REPOSITORY) private readonly makeRepository: IMakeRepository,
    @InjectQueue(INGESTION_QUEUE_NAME) private readonly queue: Queue,
  ) {}
  async start(limit: number) {
    this.logger.log('Starting vehicle data ingestion');
    // I wanted to use .stream but the sqlite driver does not support it, so we
    // have to load all records in memory
    const makes = await this.vehicleDataSource.fetchAllMakes();
    const randomMakes = shuffle(makes);
    let domainEntities: XMLMake[];
    try {
      const recordsToProcess =
        limit === 0 ? randomMakes : randomMakes.splice(0, limit);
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
      await this.makeRepository.saveAll(domainEntities);
    } catch (error: unknown) {
      const err = new PersistenceError('Failed to persist makes', {
        cause: error,
        context: { makeCount: domainEntities.length },
      });
      this.logger.error(err, err.stack, IngestVehicleDataService.name);
      throw err;
    }

    const job = await this.queue.add(
      'ingestion',
      {},
      {
        attempts: 1,
        jobId: 'vehicles-ingestion',
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
    return job;
  }
}
