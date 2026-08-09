import { getQueueToken } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { RawMakeFactory } from '@/test/helpers/factories';
import { INGESTION_QUEUE_NAME } from '@/vehicules/constants/queues';
import { PersistenceError } from '@/vehicules/domain/errors';
import { XMLMake } from '@/vehicules/infrastructure/transform/xml';
import { MAKE_REPOSITORY } from '@/vehicules/domain/ports/make-repository.port';
import { VEHICLE_DATA_SOURCE } from '@/vehicules/domain/ports/vehicle-data-source.port';
import { IngestVehicleDataService } from './ingest-vehicle-data.service';

describe('IngestVehicleDataService', () => {
  let service: IngestVehicleDataService;
  let dataSource: {
    fetchAllMakes: jest.Mock;
    fetchVehicleTypesForMake: jest.Mock;
  };
  let repository: { saveAll: jest.Mock };
  let queue: { add: jest.Mock };

  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  beforeEach(async () => {
    dataSource = {
      fetchAllMakes: jest.fn(),
      fetchVehicleTypesForMake: jest.fn(),
    };
    repository = { saveAll: jest.fn() };
    queue = { add: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        IngestVehicleDataService,
        { provide: VEHICLE_DATA_SOURCE, useValue: dataSource },
        { provide: MAKE_REPOSITORY, useValue: repository },
        { provide: getQueueToken(INGESTION_QUEUE_NAME), useValue: queue },
      ],
    }).compile();

    service = moduleRef.get(IngestVehicleDataService);
  });

  it('persists fetched makes and enqueues a single ingestion job', async () => {
    const rawMakes = [
      RawMakeFactory.build(),
      RawMakeFactory.build(),
      RawMakeFactory.build(),
    ];
    dataSource.fetchAllMakes.mockResolvedValue(rawMakes);
    queue.add.mockResolvedValue({ id: 1 });

    const job = await service.start(0);

    expect(dataSource.fetchAllMakes).toHaveBeenCalledTimes(1);
    expect(repository.saveAll).toHaveBeenCalledTimes(1);
    const saved = (repository.saveAll.mock.calls[0] as [XMLMake[]])[0];
    expect(saved.map((m) => m.makeId).sort()).toEqual(
      rawMakes.map((m) => m.Make_ID).sort(),
    );

    expect(queue.add).toHaveBeenCalledTimes(1);
    expect(queue.add).toHaveBeenCalledWith(
      'ingestion',
      {},
      {
        attempts: 1,
        jobId: 'vehicles-ingestion',
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
    expect(job).toEqual({ id: 1 });
  });

  it('persists only the first `limit` makes', async () => {
    const rawMakes = [
      RawMakeFactory.build(),
      RawMakeFactory.build(),
      RawMakeFactory.build(),
      RawMakeFactory.build(),
      RawMakeFactory.build(),
    ];
    dataSource.fetchAllMakes.mockResolvedValue(rawMakes);

    await service.start(2);
    // Don't like this but shuffle gets in the way
    const saved = (repository.saveAll.mock.calls[0] as [XMLMake[]])[0];
    expect(saved).toHaveLength(2);
  });

  it('does not persist or enqueue anything when fetching makes fails', async () => {
    dataSource.fetchAllMakes.mockRejectedValue(new Error('random error'));

    await expect(service.start(0)).rejects.toThrow('random error');

    expect(repository.saveAll).not.toHaveBeenCalled();
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('wraps unexpected persistence failures in a PersistenceError', async () => {
    dataSource.fetchAllMakes.mockResolvedValue([RawMakeFactory.build()]);
    repository.saveAll.mockRejectedValue(new Error('db down'));

    await expect(service.start(0)).rejects.toBeInstanceOf(PersistenceError);

    expect(queue.add).not.toHaveBeenCalled();
  });

  it('does not enqueue anything when enqueuing the job fails', async () => {
    dataSource.fetchAllMakes.mockResolvedValue([RawMakeFactory.build()]);
    queue.add.mockRejectedValue(new Error('redis down'));

    await expect(service.start(0)).rejects.toThrow('redis down');
  });
});
