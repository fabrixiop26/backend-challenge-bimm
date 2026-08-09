import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { MakeEntity } from './make.entity';
import { VehicleTypeEntity } from './vehicle-type.entity';
import { MakeRepository } from './make.repository';
import { MakeEntityFactory } from '@/test/helpers/factories';

describe('MakeRepository', () => {
  let dataSource: DataSource;
  let repository: MakeRepository;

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
  });

  afterEach(async () => {
    await dataSource.query('DELETE FROM vehicle_types');
    await dataSource.query('DELETE FROM makes');
    await dataSource.destroy();
  });

  describe('saveAll', () => {
    it('persists makes', async () => {
      const entities = [MakeEntityFactory.build(), MakeEntityFactory.build()];
      await repository.saveAll(entities);
      await expect(repository.findAll()).resolves.toEqual(entities);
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

  describe('findById / count', () => {
    it('returns a make by id or null', async () => {
      const makeEntity = MakeEntityFactory.build();
      await repository.saveAll([makeEntity]);

      await expect(repository.findById(makeEntity.makeId)).resolves.toEqual(
        makeEntity,
      );
      await expect(repository.findById(999)).resolves.toBeNull();
    });

    it('counts makes', async () => {
      await repository.saveAll([
        MakeEntityFactory.build(),
        MakeEntityFactory.build(),
      ]);

      await expect(repository.count()).resolves.toBe(2);
    });
  });
});
