import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { XMLParser } from 'fast-xml-parser';
import { catchError, firstValueFrom } from 'rxjs';
import {
  IVehicleDataSource,
  RawMake,
  RawVehicleType,
} from '@/vehicules/domain/ports/vehicle-data-source.port';

interface XMLResponse<T> {
  Response: {
    Count: number;
    Message: string;
    Results: T;
  };
}

type AllMakesXMLResponse = XMLResponse<{
  AllVehicleMakes: Array<RawMake>;
}>;

type VehicleTypesForMakeXMLResponse = XMLResponse<{
  VehicleTypesForMakeIds: Array<RawVehicleType>;
}>;

@Injectable()
export class VehicleDataSource implements IVehicleDataSource {
  private readonly logger = new Logger(VehicleDataSource.name);
  private readonly parser = new XMLParser();
  constructor(
    private readonly httpService: HttpService,
    private readonly config: ConfigService,
  ) {}

  async fetchAllMakes(): Promise<RawMake[]> {
    const baseUrl = this.config.getOrThrow<string>('ingestion.apiUrl');
    const response = await firstValueFrom(
      this.httpService
        .get<string>(`${baseUrl}/vehicles/getallmakes?format=XML`)
        .pipe(
          catchError((error: AxiosError) => {
            this.logger.error(error.response?.data);
            throw new Error('An error ocurred while trying to fetch');
          }),
        ),
    );
    const data = this.parser.parse(response.data) as AllMakesXMLResponse;
    /* return data.Response.Results.AllVehicleMakes.map((raw) =>
      plainToInstance(RawMake, raw, { excludeExtraneousValues: true }),
    ); */
    return data.Response.Results.AllVehicleMakes;
  }
  async fetchVehicleTypesForMake(makeId: number): Promise<RawVehicleType[]> {
    const baseUrl = this.config.getOrThrow<string>('app.ingestionApiUrl');
    const response = await firstValueFrom(
      this.httpService
        .get<string>(
          `${baseUrl}/vehicles/GetVehicleTypesForMakeId/${makeId}?format=xml`,
        )
        .pipe(
          catchError((error: AxiosError) => {
            this.logger.error(error.response?.data);
            throw new Error('An error ocurred while trying to fetch');
          }),
        ),
    );
    const data = this.parser.parse(
      response.data,
    ) as VehicleTypesForMakeXMLResponse;
    /* return data.Response.Results.VehicleTypesForMakeIds.map((raw) =>
      plainToInstance(RawVehicleType, raw, { excludeExtraneousValues: true }),
    ); */
    return data.Response.Results.VehicleTypesForMakeIds;
  }
}
