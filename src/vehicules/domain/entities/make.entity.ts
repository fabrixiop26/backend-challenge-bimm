import { VehicleType } from './vehicle-type.entity';

export interface MakeWithTypes {
  makeId: string;
  makeName: string;
  vehicleTypes: VehicleType[];
}
