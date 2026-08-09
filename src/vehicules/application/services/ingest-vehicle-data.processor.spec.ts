import { Test } from '@nestjs/testing';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { MakeFactory, RawVehicleTypeFactory } from '@/test/helpers/factories';
import { Make } from '@/vehicules/domain/entities/make';
import { MAKE_REPOSITORY } from '@/vehicules/domain/ports/make-repository.port';
import { VEHICLE_DATA_SOURCE } from '@/vehicules/domain/ports/vehicle-data-source.port';
import { IngestVehicleDataProcessor } from './ingest-vehicle-data.processor';

describe('IngestVehicleDataProcessor', () => {
  let processor: IngestVehicleDataProcessor;
  let dataSource: { fetchVehicleTypesForMake: jest.Mock };
  let repository: { saveVehicleTypes: jest.Mock };

  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  beforeEach(async () => {
    dataSource = { fetchVehicleTypesForMake: jest.fn() };
    repository = { saveVehicleTypes: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        IngestVehicleDataProcessor,
        { provide: VEHICLE_DATA_SOURCE, useValue: dataSource },
        { provide: MAKE_REPOSITORY, useValue: repository },
      ],
    }).compile();

    processor = moduleRef.get(IngestVehicleDataProcessor);
  });

  it('fetches and persists vehicle types tagged with the job make id', async () => {
    const make = MakeFactory.build();
    const rawTypes = [RawVehicleTypeFactory.build()];
    dataSource.fetchVehicleTypesForMake.mockResolvedValue(rawTypes);

    const job = { data: make } as Job<Make>;

    await processor.process(job);

    expect(dataSource.fetchVehicleTypesForMake).toHaveBeenCalledWith(
      make.makeId,
    );
    expect(repository.saveVehicleTypes).toHaveBeenCalledTimes(1);
    expect(repository.saveVehicleTypes).toHaveBeenCalledWith(make.makeId, [
      {
        typeId: rawTypes[0].VehicleTypeId,
        typeName: rawTypes[0].VehicleTypeName,
      },
    ]);
  });

  it('propagates fetch errors so the queue can retry the job', async () => {
    const make = MakeFactory.build();
    dataSource.fetchVehicleTypesForMake.mockRejectedValue(new Error('timeout'));

    await expect(
      processor.process({ data: make } as Job<Make>),
    ).rejects.toThrow('timeout');
    expect(repository.saveVehicleTypes).not.toHaveBeenCalled();
  });
});
