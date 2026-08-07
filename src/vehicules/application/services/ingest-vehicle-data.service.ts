import { Inject, Injectable } from '@nestjs/common';
import {
  IMakeRepository,
  MAKE_REPOSITORY,
} from 'vehicules/domain/ports/make-repository.port';
import {
  VEHICLE_DATA_SOURCE,
  type IVehicleDataSource,
} from 'vehicules/domain/ports/vehicle-data-source.port';

@Injectable()
export class IngestVehicleDataService {
  constructor(
    @Inject(VEHICLE_DATA_SOURCE)
    private readonly vehicleDataSource: IVehicleDataSource,
    @Inject(MAKE_REPOSITORY) private readonly repository: IMakeRepository,
  ) {}
}
