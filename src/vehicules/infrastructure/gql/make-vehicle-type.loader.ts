import { Inject, Injectable } from '@nestjs/common';
import { VehicleTypeGql } from './vehicle-type.type';
import {
  type IVehicleTypeRepository,
  VEHICLE_TYPE_REPOSITORY,
} from '@/vehicules/domain/ports/vehicle-type-repository.port';
import {
  DataloaderFactory,
  type Aggregated,
  type LoaderFrom,
} from '@strv/nestjs-dataloader';

type MakeVehicleTypeInfo = Aggregated<number, VehicleTypeGql>;

export type MakeVehicleTypeLoader = LoaderFrom<MakeVehicleTypeLoaderFactory>;

@Injectable()
export class MakeVehicleTypeLoaderFactory extends DataloaderFactory<
  number,
  MakeVehicleTypeInfo
> {
  constructor(
    @Inject(VEHICLE_TYPE_REPOSITORY)
    private readonly vehicleTypeRepository: IVehicleTypeRepository,
  ) {
    super();
  }
  async load(ids: number[]): Promise<MakeVehicleTypeInfo[]> {
    const vehicleTypes = await this.vehicleTypeRepository.findAll({
      makeIdOrIds: ids,
    });

    return this.aggregateBy(vehicleTypes, (v) => v.makeId);
  }
  id(entity: MakeVehicleTypeInfo): number {
    return entity.id;
  }
}
