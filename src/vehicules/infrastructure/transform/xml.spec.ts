import { plainToInstance } from 'class-transformer';
import { XMLMake, XMLVehicleType } from './xml';
import {
  RawMakeFactory,
  RawVehicleTypeFactory,
} from '@/test/helpers/factories';

describe('XML transforms', () => {
  describe('XMLMake', () => {
    it('maps raw XML fields correctly', () => {
      const payload = RawMakeFactory.build();
      const make = plainToInstance(XMLMake, payload, {
        excludeExtraneousValues: true,
      });

      expect(make).toBeInstanceOf(XMLMake);
      expect(make.makeId).toBe(payload.Make_ID);
      expect(make.makeName).toBe(payload.Make_Name);
    });
  });

  describe('XMLVehicleType', () => {
    it('maps raw fields fields correctly', () => {
      const payload = RawVehicleTypeFactory.build();
      const vehicleType = plainToInstance(XMLVehicleType, payload, {
        excludeExtraneousValues: true,
      });

      expect(vehicleType).toBeInstanceOf(XMLVehicleType);
      expect(vehicleType.typeId).toBe(payload.VehicleTypeId);
      expect(vehicleType.typeName).toBe(payload.VehicleTypeName);
    });
  });
});
