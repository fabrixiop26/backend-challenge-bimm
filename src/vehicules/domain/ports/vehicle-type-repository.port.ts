import { VehicleTypeWithMakeId } from '../entities/vehicle-type';

export const VEHICLE_TYPE_REPOSITORY = Symbol('VEHICLE_TYPE_REPOSITORY');

export interface FindAllOptions {
  limit?: number;
  offset?: number;
  makeIdOrIds?: number | number[];
}

export interface IVehicleTypeRepository {
  saveAll(makes: VehicleTypeWithMakeId[]): Promise<void>;
  findAll(options?: FindAllOptions): Promise<VehicleTypeWithMakeId[]>;
  findById(makeId: number): Promise<VehicleTypeWithMakeId | null>;
  count(): Promise<number>;
}
