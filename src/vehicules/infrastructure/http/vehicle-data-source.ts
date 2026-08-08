import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { XMLParser } from 'fast-xml-parser';
import { firstValueFrom } from 'rxjs';
import {
  VehicleDataSourceError,
  XmlParseError,
} from '@/vehicules/domain/errors';
import {
  IVehicleDataSource,
  RawMake,
  RawVehicleType,
} from '@/vehicules/domain/ports/vehicle-data-source.port';

interface XMLResponse<T> {
  Response?: { Results?: T };
}

type AllMakesXMLResponse = XMLResponse<{ AllVehicleMakes: RawMake[] }>;
type VehicleTypesForMakeXMLResponse = XMLResponse<{
  VehicleTypesForMakeIds: RawVehicleType[];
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
    const xml = await this.fetch(`${baseUrl}/vehicles/getallmakes?format=XML`);
    const data = this.parseXml<AllMakesXMLResponse>(xml);
    return this.extractResults(data, 'AllVehicleMakes');
  }

  async fetchVehicleTypesForMake(makeId: number): Promise<RawVehicleType[]> {
    const baseUrl = this.config.getOrThrow<string>('ingestion.apiUrl');
    const xml = await this.fetch(
      `${baseUrl}/vehicles/GetVehicleTypesForMakeId/${makeId}?format=xml`,
    );
    const data = this.parseXml<VehicleTypesForMakeXMLResponse>(xml);
    return this.extractResults(data, 'VehicleTypesForMakeIds');
  }

  private async fetch(url: string): Promise<string> {
    try {
      const response = await firstValueFrom(this.httpService.get<string>(url));
      return response.data;
    } catch (error) {
      const status =
        error instanceof AxiosError ? error.response?.status : undefined;
      const err = new VehicleDataSourceError(
        status != null
          ? `Failed to fetch ${url} (status ${status})`
          : `Failed to fetch ${url}`,
        { cause: error },
      );
      this.logger.error(err, err.stack, VehicleDataSource.name);
      throw err;
    }
  }

  private parseXml<T>(xml: string): T {
    try {
      return this.parser.parse(xml) as T;
    } catch (error) {
      const err = new XmlParseError('Failed to parse XML response', {
        cause: error,
      });
      this.logger.error(err, err.stack, VehicleDataSource.name);
      throw err;
    }
  }

  private extractResults<T>(
    data: XMLResponse<{ [key: string]: T | T[] }>,
    key: string,
  ): T[] {
    const raw = data.Response?.Results?.[key];
    if (raw == null) {
      const err = new XmlParseError(`XML response is missing "${key}"`);
      this.logger.error(err, err.stack, VehicleDataSource.name);
      throw err;
    }
    return Array.isArray(raw) ? raw : [raw];
  }
}
