import { Test } from '@nestjs/testing';
import { VEHICLE_TYPE_REPOSITORY } from '@/vehicules/domain/ports/vehicle-type-repository.port';
import { MakeVehicleTypeLoaderFactory } from './make-vehicle-type.loader';

describe('MakeVehicleTypeLoaderFactory', () => {
  let loaderFactory: MakeVehicleTypeLoaderFactory;
  let vehicleTypeRepository: { findForMake: jest.Mock };

  beforeEach(async () => {
    vehicleTypeRepository = { findForMake: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        MakeVehicleTypeLoaderFactory,
        { provide: VEHICLE_TYPE_REPOSITORY, useValue: vehicleTypeRepository },
      ],
    }).compile();

    loaderFactory = moduleRef.get(MakeVehicleTypeLoaderFactory);
  });

  it('loads vehicle types grouped by make id', async () => {
    vehicleTypeRepository.findForMake.mockResolvedValue([
      { typeId: 1, typeName: 'Car', makeId: 10 },
      { typeId: 2, typeName: 'Truck', makeId: 10 },
      { typeId: 3, typeName: 'Van', makeId: 20 },
    ]);

    const result = await loaderFactory.load([10, 20]);

    expect(vehicleTypeRepository.findForMake).toHaveBeenCalledWith([10, 20]);
    expect(result).toEqual([
      {
        id: 10,
        values: [
          { typeId: 1, typeName: 'Car', makeId: 10 },
          { typeId: 2, typeName: 'Truck', makeId: 10 },
        ],
      },
      {
        id: 20,
        values: [{ typeId: 3, typeName: 'Van', makeId: 20 }],
      },
    ]);
  });

  it('returns an empty result when no make has vehicle types', async () => {
    vehicleTypeRepository.findForMake.mockResolvedValue([]);

    const result = await loaderFactory.load([10]);

    expect(result).toEqual([]);
  });

  it('exposes the aggregate key via id()', () => {
    expect(loaderFactory.id({ id: 7, values: [] })).toBe(7);
  });
});
