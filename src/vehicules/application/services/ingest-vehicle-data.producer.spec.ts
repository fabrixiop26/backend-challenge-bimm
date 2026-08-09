import { Test } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { MakeFactory } from '@/test/helpers/factories';
import { VEHICLES_QUEUE_NAME } from '@/vehicules/constants/queues';
import { MAKE_REPOSITORY } from '@/vehicules/domain/ports/make-repository.port';
import { IngestVehicleJobProducer } from './ingest-vehicle-data.producer';

describe('IngestVehicleJobProducer', () => {
  let producer: IngestVehicleJobProducer;
  let repository: { findAll: jest.Mock };
  let queue: { addBulk: jest.Mock };

  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  beforeEach(async () => {
    repository = { findAll: jest.fn() };
    queue = { addBulk: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        IngestVehicleJobProducer,
        { provide: MAKE_REPOSITORY, useValue: repository },
        { provide: getQueueToken(VEHICLES_QUEUE_NAME), useValue: queue },
      ],
    }).compile();

    producer = moduleRef.get(IngestVehicleJobProducer);
  });

  it('enqueues one process-item job per make with dedup and retry options', async () => {
    const makes = [MakeFactory.build(), MakeFactory.build()];
    repository.findAll.mockResolvedValue(makes);

    await producer.process();

    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(queue.addBulk).toHaveBeenCalledTimes(1);
    expect(queue.addBulk).toHaveBeenCalledWith([
      {
        name: 'process-item',
        data: { makeId: makes[0].makeId },
        opts: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 3000 },
          jobId: `vehicles-for-make-${makes[0].makeId}`,
          removeOnComplete: true,
          removeOnFail: 100,
        },
      },
      {
        name: 'process-item',
        data: { makeId: makes[1].makeId },
        opts: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 3000 },
          jobId: `vehicles-for-make-${makes[1].makeId}`,
          removeOnComplete: true,
          removeOnFail: 100,
        },
      },
    ]);
  });

  it('chunks bulk enqueue into batches of 100', async () => {
    const lengths: number[] = [];
    queue.addBulk.mockImplementation((jobs: unknown[]) => {
      lengths.push(jobs.length);
      return Promise.resolve();
    });
    repository.findAll.mockResolvedValue(
      Array.from({ length: 250 }, () => MakeFactory.build()),
    );

    await producer.process();

    expect(lengths).toEqual([100, 100, 50]);
  });

  it('swallows and logs errors while loading makes', async () => {
    repository.findAll.mockRejectedValue(new Error('db down'));

    await expect(producer.process()).resolves.toBeUndefined();
    expect(queue.addBulk).not.toHaveBeenCalled();
  });

  it('swallows and logs errors while enqueuing jobs', async () => {
    repository.findAll.mockResolvedValue([MakeFactory.build()]);
    queue.addBulk.mockRejectedValue(new Error('redis down'));

    await expect(producer.process()).resolves.toBeUndefined();
  });
});
