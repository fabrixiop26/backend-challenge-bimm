import { Inject, Injectable } from '@nestjs/common';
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
import { XMLMake } from '@/vehicules/infrastructure/transform/xml';
import { VEHICLES_QUEUE_NAME } from '@/vehicules/constants/queues';

@Injectable()
export class IngestVehicleDataService {
  constructor(
    @Inject(VEHICLE_DATA_SOURCE)
    private readonly vehicleDataSource: IVehicleDataSource,
    @Inject(MAKE_REPOSITORY) private readonly repository: IMakeRepository,
    @InjectQueue(VEHICLES_QUEUE_NAME) private queue: Queue,
  ) {}
  async start() {
    const makes = await this.vehicleDataSource.fetchAllMakes();
    const domainEntities = plainToInstance(XMLMake, makes, {
      excludeExtraneousValues: true,
    });
    await this.repository.saveAll(domainEntities);
    const jobs: Parameters<typeof this.queue.addBulk>[0] = domainEntities.map(
      (make) => ({
        data: make,
        name: 'process-item',
        opts: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 3000 },
        },
      }),
    );

    await this.queue.addBulk(jobs);
  }
}
