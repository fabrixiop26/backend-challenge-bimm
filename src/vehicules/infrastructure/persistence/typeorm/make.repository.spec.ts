import { Test } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { MakeEntity } from './make.entity';
import { VehicleTypeEntity } from './vehicle-type.entity';
import { MakeRepository } from './make.repository';
import {
  MakeEntityFactory,
  VehicleTypeFactory,
} from '@/test/helpers/factories';

describe('MakeRepository', () => {
  let dataSource: DataSource;
  let repository: MakeRepository;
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
      providers: [MakeRepository],
    }).compile();

    dataSource = module.get(DataSource);
    repository = module.get(MakeRepository);
    typeRepo = module.get(getRepositoryToken(VehicleTypeEntity));
  });

  afterEach(async () => {
    await dataSource.query('DELETE FROM make_vehicle_types');
    await dataSource.query('DELETE FROM vehicle_types');
    await dataSource.query('DELETE FROM makes');
    await dataSource.destroy();
  });

  const links = () =>
    dataSource.query(
      'SELECT make_id as makeId, vehicle_type_id as typeId FROM make_vehicle_types ORDER BY make_id, vehicle_type_id',
    );

  describe('saveAll', () => {
    it('persists makes', async () => {
      const entities = [MakeEntityFactory.build(), MakeEntityFactory.build()];
      await repository.saveAll(entities);
      await expect(repository.findAll()).resolves.toEqual(entities);
    });
  });

  describe('saveVehicleTypes', () => {
    it('links the vehicle types to the make', async () => {
      const make = MakeEntityFactory.build();
      await repository.saveAll([make]);

      await repository.saveVehicleTypes(make.makeId, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Passenger Car' }),
        VehicleTypeFactory.build({ typeId: 20, typeName: 'Truck' }),
      ]);

      expect(await typeRepo.count()).toBe(2);
      await expect(links()).resolves.toEqual([
        { makeId: make.makeId, typeId: 10 },
        { makeId: make.makeId, typeId: 20 },
      ]);
    });

    it('does not duplicate types or links on re-run', async () => {
      const make = MakeEntityFactory.build();
      await repository.saveAll([make]);
      const types = [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Passenger Car' }),
      ];

      await repository.saveVehicleTypes(make.makeId, types);
      await repository.saveVehicleTypes(make.makeId, types);

      expect(await typeRepo.count()).toBe(1);
      await expect(links()).resolves.toEqual([
        { makeId: make.makeId, typeId: 10 },
      ]);
    });

    it('shares a single vehicle type row across makes', async () => {
      const make1 = MakeEntityFactory.build();
      const make2 = MakeEntityFactory.build();
      await repository.saveAll([make1, make2]);
      const types = [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Passenger Car' }),
      ];

      await repository.saveVehicleTypes(make1.makeId, types);
      await repository.saveVehicleTypes(make2.makeId, types);

      expect(await typeRepo.count()).toBe(1);
      await expect(links()).resolves.toEqual([
        { makeId: make1.makeId, typeId: 10 },
        { makeId: make2.makeId, typeId: 10 },
      ]);
    });

    it('updates the name of an existing vehicle type', async () => {
      const make = MakeEntityFactory.build();
      await repository.saveAll([make]);

      await repository.saveVehicleTypes(make.makeId, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Old Name' }),
      ]);
      await repository.saveVehicleTypes(make.makeId, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'New Name' }),
      ]);

      const type = await typeRepo.findOneBy({ typeId: 10 });
      expect(type?.typeName).toBe('New Name');
      expect(await typeRepo.count()).toBe(1);
    });

    it('throws when the make does not exist', async () => {
      await expect(
        repository.saveVehicleTypes(999, [
          VehicleTypeFactory.build({ typeId: 10, typeName: 'Car' }),
        ]),
      ).rejects.toThrow();
    });
  });

  describe('findAll', () => {
    it('returns persisted makes', async () => {
      const makeEntity = MakeEntityFactory.build();
      await repository.saveAll([makeEntity]);

      await expect(repository.findAll()).resolves.toEqual([makeEntity]);
    });

    it('respects limit and offset', async () => {
      const makeEntities = [
        MakeEntityFactory.build(),
        MakeEntityFactory.build(),
        MakeEntityFactory.build(),
      ];
      await repository.saveAll(makeEntities);

      await expect(
        repository.findAll({ limit: 2, offset: 1 }),
      ).resolves.toEqual(makeEntities.splice(1, 2));
    });
  });

  describe('findById', () => {
    it('returns a make by id or null', async () => {
      const makeEntity = MakeEntityFactory.build();
      await repository.saveAll([makeEntity]);

      await expect(repository.findById(makeEntity.makeId)).resolves.toEqual(
        makeEntity,
      );
      await expect(repository.findById(999)).resolves.toBeNull();
    });
  });
});
