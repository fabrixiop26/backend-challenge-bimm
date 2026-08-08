import { Test } from '@nestjs/testing';
import { MakeFactory, MakeWithTypesFactory } from '@/test/helpers/factories';
import {
  IMakeRepository,
  MAKE_REPOSITORY,
} from '@/vehicules/domain/ports/make-repository.port';
import { MakeResolver } from './make.resolver';
import { VehicleTypeGql } from './vehicle-type.type';
import { MakeVehicleTypeLoader } from './make-vehicle-type.loader';

describe('MakeResolver', () => {
  let resolver: MakeResolver;
  let repo: jest.Mocked<Pick<IMakeRepository, 'findAll' | 'findById'>>;

  beforeEach(async () => {
    repo = {
      findAll: jest.fn(),
      findById: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [MakeResolver, { provide: MAKE_REPOSITORY, useValue: repo }],
    }).compile();

    resolver = moduleRef.get(MakeResolver);
  });

  it('delegates the makes query to the repository with the pagination args', async () => {
    const makes = [MakeWithTypesFactory.build(), MakeWithTypesFactory.build()];
    repo.findAll.mockResolvedValue(makes);

    const result = await resolver.makes({ limit: 2, offset: 0 });

    expect(repo.findAll).toHaveBeenCalledWith({ limit: 2, offset: 0 });
    expect(result).toBe(makes);
  });

  it('delegates the make query to the repository by id', async () => {
    const make = MakeWithTypesFactory.build({ makeId: 7 });
    repo.findById.mockResolvedValue(make);

    const result = await resolver.make(7);

    expect(repo.findById).toHaveBeenCalledWith(7);
    expect(result).toBe(make);
  });

  it('resolves vehicle types through the loader for the parent make id', async () => {
    const make = MakeFactory.build();
    const vehicleTypes = [new VehicleTypeGql(), new VehicleTypeGql()];
    const loader: Pick<jest.Mocked<MakeVehicleTypeLoader>, 'load'> = {
      load: jest
        .fn()
        .mockResolvedValueOnce({ id: make.makeId, values: vehicleTypes }),
    };

    const result = await resolver.vehicleTypes(
      {
        ...make,
        createdAt: new Date(),
        updatedAt: new Date(),
        vehicleTypes: [],
      },
      // @ts-expect-error Just for testing
      loader,
    );

    expect(loader.load).toHaveBeenCalledTimes(1);
    expect(result).toBe(vehicleTypes);
  });
});
