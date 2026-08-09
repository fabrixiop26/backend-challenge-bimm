import { Inject, Logger } from '@nestjs/common';
import {
  type IMakeRepository,
  MAKE_REPOSITORY,
} from '@/vehicules/domain/ports/make-repository.port';
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { BulkJobOptions, Queue } from 'bullmq';
import {
  INGESTION_QUEUE_NAME,
  VEHICLES_QUEUE_NAME,
} from '@/vehicules/constants/queues';

const CHUNK_SIZE = 100;

type AddBulkJobPayload<T> = {
  name: string;
  data: T;
  opts?: BulkJobOptions;
};

@Processor(INGESTION_QUEUE_NAME)
export class IngestVehicleJobProducer extends WorkerHost {
  private readonly logger = new Logger(IngestVehicleJobProducer.name);
  constructor(
    @Inject(MAKE_REPOSITORY) private readonly makeRepository: IMakeRepository,
    @InjectQueue(VEHICLES_QUEUE_NAME) private readonly queue: Queue,
  ) {
    super();
  }
  async process() {
    try {
      this.logger.log('Starting to create vehicle data ingestion jobs');
      const makes = await this.makeRepository.findAll();
      const jobs: AddBulkJobPayload<{ makeId: number }>[] = [];
      for (const row of makes) {
        jobs.push({
          data: { makeId: row.makeId },
          name: 'process-item',
          opts: {
            attempts: 3,
            backoff: { type: 'exponential', delay: 3000 },
            // I don't want duplicate jobs
            jobId: `vehicles-for-make-${row.makeId}`,
            removeOnComplete: true,
            removeOnFail: 100,
          },
        });
        if (jobs.length === CHUNK_SIZE) {
          await this.addJobs(jobs);
          jobs.splice(0);
        }
      }
      if (jobs.length) {
        await this.addJobs(jobs);
      }
      this.logger.log('Finished creating vehicle data ingestion jobs');
    } catch (error) {
      this.logger.error(error);
    }
  }
  private async addJobs(jobs: AddBulkJobPayload<{ makeId: number }>[]) {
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
        IngestVehicleJobProducer.name,
      );
    }
  }
}
