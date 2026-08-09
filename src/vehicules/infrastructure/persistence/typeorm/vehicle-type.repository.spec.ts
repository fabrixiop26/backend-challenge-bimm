import { Test } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { MakeEntity } from './make.entity';
import { VehicleTypeEntity } from './vehicle-type.entity';
import { MakeRepository } from './make.repository';
import { VehicleTypeRepository } from './vehicle-type.repository';

describe('VehicleTypeRepository', () => {
  let dataSource: DataSource;
  let repository: VehicleTypeRepository;
  let makeRepository: MakeRepository;
  let typeRepo: Repository<VehicleTypeEntity>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [MakeEntity, VehicleTypeEntity],
          synchronize: true,
        }),
        TypeOrmModule.forFeature([MakeEntity, VehicleTypeEntity]),
      ],
      providers: [VehicleTypeRepository, MakeRepository],
    }).compile();

    dataSource = module.get(DataSource);
    repository = module.get(VehicleTypeRepository);
    makeRepository = module.get(MakeRepository);
    typeRepo = module.get(getRepositoryToken(VehicleTypeEntity));
  });

  afterEach(async () => {
    await dataSource.query('DELETE FROM make_vehicle_types');
    await dataSource.query('DELETE FROM vehicle_types');
    await dataSource.query('DELETE FROM makes');
    await dataSource.destroy();
  });

  const seedMake = (makeId: number, makeName = 'Acme') =>
    makeRepository.saveAll([{ makeId, makeName }]);

  const links = () =>
    dataSource.query(
      'SELECT make_id as makeId, vehicle_type_id as typeId FROM make_vehicle_types ORDER BY make_id, vehicle_type_id',
    );

  describe('saveForMake', () => {
    it('upserts the vehicle types and links them to the make', async () => {
      await seedMake(1);

      await repository.saveForMake(1, [
        { typeId: 10, typeName: 'Passenger Car' },
        { typeId: 20, typeName: 'Truck' },
      ]);

      const types = await typeRepo.find();
      expect(types).toHaveLength(2);
      await expect(links()).resolves.toEqual([
        { makeId: 1, typeId: 10 },
        { makeId: 1, typeId: 20 },
      ]);
    });

    it('is idempotent and does not duplicate links on re-run', async () => {
      await seedMake(1);
      const types = [{ typeId: 10, typeName: 'Passenger Car' }];

      await repository.saveForMake(1, types);
      await repository.saveForMake(1, types);

      expect(await typeRepo.count()).toBe(1);
      expect(await links()).toEqual([{ makeId: 1, typeId: 10 }]);
    });

    it('updates the name of an existing vehicle type', async () => {
      await seedMake(1);
      await repository.saveForMake(1, [{ typeId: 10, typeName: 'Old Name' }]);

      await repository.saveForMake(1, [{ typeId: 10, typeName: 'New Name' }]);

      const type = await typeRepo.findOneBy({ typeId: 10 });
      expect(type?.typeName).toBe('New Name');
      expect(await typeRepo.count()).toBe(1);
    });

    it('shares a single vehicle type row across makes', async () => {
      await seedMake(1);
      await seedMake(2);
      const types = [{ typeId: 10, typeName: 'Passenger Car' }];

      await repository.saveForMake(1, types);
      await repository.saveForMake(2, types);

      expect(await typeRepo.count()).toBe(1);
      expect(await links()).toEqual([
        { makeId: 1, typeId: 10 },
        { makeId: 2, typeId: 10 },
      ]);
    });
  });

  describe('findForMake', () => {
    it('returns vehicle types flattened with their make id', async () => {
      await seedMake(1);
      await repository.saveForMake(1, [
        { typeId: 10, typeName: 'Passenger Car' },
      ]);

      await expect(repository.findForMake(1)).resolves.toEqual([
        { typeId: 10, typeName: 'Passenger Car', makeId: 1 },
      ]);
    });

    it('returns one entry per make for a shared vehicle type', async () => {
      await seedMake(1);
      await seedMake(2);
      await repository.saveForMake(1, [{ typeId: 10, typeName: 'Car' }]);
      await repository.saveForMake(2, [{ typeId: 10, typeName: 'Car' }]);

      await expect(repository.findForMake([1, 2])).resolves.toEqual([
        { typeId: 10, typeName: 'Car', makeId: 1 },
        { typeId: 10, typeName: 'Car', makeId: 2 },
      ]);
    });

    it('returns an empty array for a make without vehicle types', async () => {
      await seedMake(1);

      await expect(repository.findForMake(1)).resolves.toEqual([]);
    });
  });

  describe('findAll / findById / count', () => {
    it('returns all vehicle types regardless of make', async () => {
      await seedMake(1);
      await repository.saveForMake(1, [
        { typeId: 10, typeName: 'Car' },
        { typeId: 20, typeName: 'Truck' },
      ]);

      await expect(repository.findAll()).resolves.toEqual([
        { typeId: 10, typeName: 'Car' },
        { typeId: 20, typeName: 'Truck' },
      ]);
      await expect(repository.count()).resolves.toBe(2);
    });

    it('respects limit and offset', async () => {
      await seedMake(1);
      await repository.saveForMake(1, [
        { typeId: 10, typeName: 'Car' },
        { typeId: 20, typeName: 'Truck' },
        { typeId: 30, typeName: 'Van' },
      ]);

      await expect(
        repository.findAll({ limit: 2, offset: 1 }),
      ).resolves.toEqual([
        { typeId: 20, typeName: 'Truck' },
        { typeId: 30, typeName: 'Van' },
      ]);
    });

    it('finds a vehicle type by id or returns null', async () => {
      await seedMake(1);
      await repository.saveForMake(1, [{ typeId: 10, typeName: 'Car' }]);

      await expect(repository.findById(10)).resolves.toEqual({
        typeId: 10,
        typeName: 'Car',
      });
      await expect(repository.findById(999)).resolves.toBeNull();
    });
  });
});
