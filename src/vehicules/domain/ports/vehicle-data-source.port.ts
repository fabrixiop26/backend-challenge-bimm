export const VEHICLE_DATA_SOURCE = Symbol('VEHICLE_DATA_SOURCE');

export interface RawMake {
  Make_ID: string;
  Make_Name: string;
}

export interface RawVehicleType {
  VehicleTypeId: string;
  VehicleTypeName: string;
}

export interface IVehicleDataSource {
  fetchAllMakes(): Promise<RawMake[]>;
  fetchVehicleTypesForMake(makeId: string): Promise<RawVehicleType[]>;
}
