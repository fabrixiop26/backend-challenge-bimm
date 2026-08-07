import { RawMake, RawVehicleType } from './vehicle-data-source.port';
import { MakeWithTypes } from '../entities/make.entity';

export const TRANSFORMER_PORT = Symbol('ITransformer');

export interface ITransformer {
  combine(
    makes: RawMake[],
    typesByMakeId: Map<string, RawVehicleType[]>,
  ): MakeWithTypes[];
}
