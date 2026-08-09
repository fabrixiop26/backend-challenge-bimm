import { faker } from '@faker-js/faker';
import type { Make, MakeWithTypes } from '@/vehicules/domain/entities/make';
import type {
  VehicleType,
  VehicleTypeWithMakeId,
} from '@/vehicules/domain/entities/vehicle-type';
import type {
  RawMake,
  RawVehicleType,
} from '@/vehicules/domain/ports/vehicle-data-source.port';
import { MakeEntity } from '@/vehicules/infrastructure/persistence/typeorm/make.entity';
import { VehicleTypeEntity } from '@/vehicules/infrastructure/persistence/typeorm/vehicle-type.entity';

export class MakeFactory {
  private static nextId = 0;

  static build(overrides: Partial<Make> = {}): Make {
    const makeId = MakeFactory.nextId++;
    return { makeId, makeName: faker.vehicle.manufacturer(), ...overrides };
  }
}

export class RawMakeFactory {
  private static nextId = 0;

  static build(overrides: Partial<RawMake> = {}): RawMake {
    const makeId = RawMakeFactory.nextId++;
    return {
      Make_ID: makeId,
      Make_Name: faker.vehicle.manufacturer(),
      ...overrides,
    };
  }
}

export class VehicleTypeFactory {
  private static nextId = 0;

  static build(overrides: Partial<VehicleType> = {}): VehicleType {
    const typeId = VehicleTypeFactory.nextId++;
    return { typeId, typeName: faker.vehicle.type(), ...overrides };
  }

  static buildForMake(
    makeId: number,
    overrides: Partial<VehicleTypeWithMakeId> = {},
  ): VehicleTypeWithMakeId {
    return { ...VehicleTypeFactory.build(overrides), makeId };
  }
}

export class RawVehicleTypeFactory {
  private static nextId = 0;

  static build(overrides: Partial<RawVehicleType> = {}): RawVehicleType {
    const typeId = RawVehicleTypeFactory.nextId++;
    return {
      VehicleTypeId: typeId,
      VehicleTypeName: faker.vehicle.type(),
      ...overrides,
    };
  }
}

export class MakeWithTypesFactory {
  static build(overrides: Partial<MakeWithTypes> = {}): MakeWithTypes {
    const make = MakeFactory.build(overrides);
    const vehicleTypes = faker.helpers.multiple(
      () => VehicleTypeFactory.buildForMake(make.makeId),
      { count: faker.number.int({ min: 1, max: 8 }) },
    );
    return { ...make, vehicleTypes, ...overrides };
  }
}

export class MakeEntityFactory {
  private static nextId = 0;

  static build(overrides: Partial<MakeEntity> = {}): MakeEntity {
    const makeId = MakeEntityFactory.nextId++;
    return {
      makeId,
      makeName: faker.vehicle.manufacturer(),
      ...overrides,
    };
  }
}

export class VehicleTypeEntityFactory {
  private static nextId = 0;

  static build(overrides: Partial<VehicleTypeEntity> = {}): VehicleTypeEntity {
    const nextId = VehicleTypeEntityFactory.nextId++;
    return {
      typeId: nextId,
      typeName: faker.vehicle.manufacturer(),
      makes: [],
      ...overrides,
    };
  }
}
