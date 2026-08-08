import { Expose, Type } from 'class-transformer';

export class XMLMake {
  @Expose({ name: 'Make_ID' })
  @Type(() => Number)
  makeId!: number;

  @Expose({ name: 'Make_Name' })
  makeName!: string;
}

export class XMLVehicleType {
  @Expose({ name: 'VehicleTypeId' })
  @Type(() => Number)
  typeId!: number;

  @Expose({ name: 'VehicleTypeName' })
  typeName!: string;
}
