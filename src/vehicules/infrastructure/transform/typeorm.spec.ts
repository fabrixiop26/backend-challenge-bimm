import { MakeFactory, VehicleTypeFactory } from '@/test/helpers/factories';
import { MakeEntity } from '@/vehicules/infrastructure/persistence/typeorm/make.entity';
import { toDomain, toEntity } from './typeorm';

describe('TypeORM', () => {
  describe('toEntity', () => {
    it('maps a domain make to a MakeEntity', () => {
      const make = MakeFactory.build();

      const entity = toEntity(make);

      expect(entity).toBeInstanceOf(MakeEntity);
      expect(entity.makeId).toBe(make.makeId);
      expect(entity.makeName).toBe(make.makeName);
    });
  });

  describe('toDomain', () => {
    it('maps a MakeEntity back to a domain make with its vehicle types', () => {
      const makeId = 42;
      const vehicleTypes = [
        VehicleTypeFactory.build(),
        VehicleTypeFactory.build(),
      ];
      const entity = {
        makeId,
        makeName: 'BMW',
        vehicleTypes,
      } as unknown as MakeEntity;

      expect(toDomain(entity)).toEqual({
        makeId,
        makeName: 'BMW',
        vehicleTypes,
      });
    });

    it('returns an empty vehicle types array when not present', () => {
      const entity = {
        makeId: 1,
        makeName: 'AUDI',
      } as unknown as MakeEntity;

      expect(toDomain(entity).vehicleTypes).toEqual([]);
    });
  });
});
