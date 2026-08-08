import { getQueueToken } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { RawMakeFactory } from '@/test/helpers/factories';
import { VEHICLES_QUEUE_NAME } from '@/vehicules/constants/queues';
import { PersistenceError } from '@/vehicules/domain/errors';
import { XMLMake } from '@/vehicules/infrastructure/transform/xml';
import { MAKE_REPOSITORY } from '@/vehicules/domain/ports/make-repository.port';
import { VEHICLE_DATA_SOURCE } from '@/vehicules/domain/ports/vehicle-data-source.port';
import { IngestVehicleDataService } from './ingest-vehicle-data.service';
import { plainToInstance } from 'class-transformer';
import { ConfigService } from '@nestjs/config';

describe('IngestVehicleDataService', () => {
  let service: IngestVehicleDataService;
  let dataSource: {
    fetchAllMakes: jest.Mock;
    fetchVehicleTypesForMake: jest.Mock;
  };
  let repository: { saveAll: jest.Mock };
  let queue: { addBulk: jest.Mock; add: jest.Mock };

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
    queue = { addBulk: jest.fn(), add: jest.fn() };
    const config = {
      getOrThrow: jest.fn(() => 0),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        IngestVehicleDataService,
        { provide: VEHICLE_DATA_SOURCE, useValue: dataSource },
        { provide: MAKE_REPOSITORY, useValue: repository },
        { provide: getQueueToken(VEHICLES_QUEUE_NAME), useValue: queue },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    service = moduleRef.get(IngestVehicleDataService);
  });

  it('persists fetched makes and enqueues one job per make', async () => {
    const rawMakes = [
      RawMakeFactory.build(),
      RawMakeFactory.build(),
      RawMakeFactory.build(),
    ];
    dataSource.fetchAllMakes.mockResolvedValue(rawMakes);

    await service.start();

    expect(dataSource.fetchAllMakes).toHaveBeenCalledTimes(1);
    expect(repository.saveAll).toHaveBeenCalledTimes(1);
    expect(repository.saveAll).toHaveBeenCalledWith(
      plainToInstance(XMLMake, rawMakes),
    );

    expect(queue.addBulk).toHaveBeenCalledTimes(1);
    expect(queue.addBulk).toHaveBeenCalledTimes(1);
  });

  it('does not persist or enqueue anything when fetching makes fails', async () => {
    dataSource.fetchAllMakes.mockRejectedValue(new Error('random error'));

    await expect(service.start()).rejects.toThrow('random error');

    expect(repository.saveAll).not.toHaveBeenCalled();
    expect(queue.addBulk).not.toHaveBeenCalled();
  });

  it('wraps unexpected persistence failures in a PersistenceError', async () => {
    dataSource.fetchAllMakes.mockResolvedValue([RawMakeFactory.build()]);
    repository.saveAll.mockRejectedValue(new Error('db down'));

    await expect(service.start()).rejects.toBeInstanceOf(PersistenceError);

    expect(queue.addBulk).not.toHaveBeenCalled();
  });

  it('does not enqueue anything when enqueuing jobs fails', async () => {
    dataSource.fetchAllMakes.mockResolvedValue([RawMakeFactory.build()]);
    queue.addBulk.mockRejectedValue(new Error('redis down'));

    await expect(service.start()).rejects.toThrow('redis down');
  });
});
