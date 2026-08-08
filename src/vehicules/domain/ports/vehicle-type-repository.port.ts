import { VehicleType, VehicleTypeWithMakeId } from '../entities/vehicle-type';

export const VEHICLE_TYPE_REPOSITORY = Symbol('VEHICLE_TYPE_REPOSITORY');

export interface FindAllOptions {
  limit?: number;
  offset?: number;
}

export interface IVehicleTypeRepository {
  saveForMake(makeId: number, types: VehicleType[]): Promise<void>;
  findAll(options?: FindAllOptions): Promise<VehicleType[]>;
  findById(id: number): Promise<VehicleType | null>;
  findForMake(makeIdOrIds: number | number[]): Promise<VehicleTypeWithMakeId[]>;
}
