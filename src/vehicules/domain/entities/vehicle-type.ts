export interface VehicleType {
  typeId: number;
  typeName: string;
}

export interface VehicleTypeWithMakeId extends VehicleType {
  makeId: number;
}
