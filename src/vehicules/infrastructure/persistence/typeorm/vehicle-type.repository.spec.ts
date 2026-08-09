import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  MakeEntityFactory,
  VehicleTypeFactory,
} from '@/test/helpers/factories';
import type { VehicleType } from '@/vehicules/domain/entities/vehicle-type';
import { MakeEntity } from './make.entity';
import { VehicleTypeEntity } from './vehicle-type.entity';
import { MakeRepository } from './make.repository';
import { VehicleTypeRepository } from './vehicle-type.repository';

describe('VehicleTypeRepository', () => {
  let dataSource: DataSource;
  let repository: VehicleTypeRepository;
  let makeRepository: MakeRepository;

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
  });

  afterEach(async () => {
    await dataSource.query('DELETE FROM make_vehicle_types');
    await dataSource.query('DELETE FROM vehicle_types');
    await dataSource.query('DELETE FROM makes');
    await dataSource.destroy();
  });

  const seedMake = (makeId: number, makeName = 'Acme') =>
    makeRepository.saveAll([MakeEntityFactory.build({ makeId, makeName })]);

  const seedTypes = (makeId: number, types: VehicleType[]) =>
    makeRepository.saveVehicleTypes(makeId, types);

  describe('findForMake', () => {
    it('returns vehicle types flattened with their make id', async () => {
      await seedMake(1);
      await seedTypes(1, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Passenger Car' }),
      ]);

      await expect(repository.findForMake(1)).resolves.toEqual([
        VehicleTypeFactory.buildForMake(1, {
          typeId: 10,
          typeName: 'Passenger Car',
        }),
      ]);
    });

    it('returns one entry per make for a shared vehicle type', async () => {
      await seedMake(1);
      await seedMake(2);
      await seedTypes(1, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Car' }),
      ]);
      await seedTypes(2, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Car' }),
      ]);

      await expect(repository.findForMake([1, 2])).resolves.toEqual([
        VehicleTypeFactory.buildForMake(1, { typeId: 10, typeName: 'Car' }),
        VehicleTypeFactory.buildForMake(2, { typeId: 10, typeName: 'Car' }),
      ]);
    });

    it('returns an empty array for a make without vehicle types', async () => {
      await seedMake(1);

      await expect(repository.findForMake(1)).resolves.toEqual([]);
    });
  });

  describe('findAll / findById', () => {
    it('returns all vehicle types regardless of make', async () => {
      await seedMake(1);
      await seedTypes(1, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Car' }),
        VehicleTypeFactory.build({ typeId: 20, typeName: 'Truck' }),
      ]);

      await expect(repository.findAll()).resolves.toEqual([
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Car' }),
        VehicleTypeFactory.build({ typeId: 20, typeName: 'Truck' }),
      ]);
    });

    it('respects limit and offset', async () => {
      await seedMake(1);
      await seedTypes(1, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Car' }),
        VehicleTypeFactory.build({ typeId: 20, typeName: 'Truck' }),
        VehicleTypeFactory.build({ typeId: 30, typeName: 'Van' }),
      ]);

      await expect(
        repository.findAll({ limit: 2, offset: 1 }),
      ).resolves.toEqual([
        VehicleTypeFactory.build({ typeId: 20, typeName: 'Truck' }),
        VehicleTypeFactory.build({ typeId: 30, typeName: 'Van' }),
      ]);
    });

    it('finds a vehicle type by id or returns null', async () => {
      await seedMake(1);
      await seedTypes(1, [
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Car' }),
      ]);

      await expect(repository.findById(10)).resolves.toEqual(
        VehicleTypeFactory.build({ typeId: 10, typeName: 'Car' }),
      );
      await expect(repository.findById(999)).resolves.toBeNull();
    });
  });
});
