import { VehicleType } from './vehicle-type';

export interface Make {
  makeId: number;
  makeName: string;
}

export interface MakeWithTypes extends Make {
  vehicleTypes: VehicleType[];
}
