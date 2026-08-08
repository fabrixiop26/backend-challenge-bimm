import { Logger } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { VehicleDataSource } from './vehicle-data-source';
import { HttpService } from '@nestjs/axios';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import {
  VehicleDataSourceError,
  XmlParseError,
} from '@/vehicules/domain/errors';

const ALL_MAKES_XML = `
  <Response xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
    <Count>2</Count>
    <Message>Response returned successfully</Message>
    <Results>
      <AllVehicleMakes>
        <Make_ID>12858</Make_ID>
        <Make_Name>#1 ALPINE CUSTOMS</Make_Name>
      </AllVehicleMakes>
      <AllVehicleMakes>
        <Make_ID>4877</Make_ID>
        <Make_Name>1/OFF KUSTOMS, LLC</Make_Name>
      </AllVehicleMakes>
    </Results>
  </Response>
`;

const SINGLE_MAKE_XML = `
  <Response xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
    <Count>1</Count>
    <Message>Response returned successfully</Message>
    <Results>
      <AllVehicleMakes>
        <Make_ID>12858</Make_ID>
        <Make_Name>#1 ALPINE CUSTOMS</Make_Name>
      </AllVehicleMakes>
    </Results>
  </Response>
`;

// I assume this is how an empty result sets looks like
const EMPTY_RESULTS_XML = `
  <Response xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
    <Count>0</Count>
    <Message>No data found</Message>
    <Results />
  </Response>
`;

const VEHICLE_TYPES_XML = `
  <Response xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
    <Count>2</Count>
    <Message>Response returned successfully</Message>
    <SearchCriteria>Make ID: 440</SearchCriteria>
    <Results>
      <VehicleTypesForMakeIds>
        <VehicleTypeId>2</VehicleTypeId>
        <VehicleTypeName>Passenger Car</VehicleTypeName>
      </VehicleTypesForMakeIds>
      <VehicleTypesForMakeIds>
        <VehicleTypeId>7</VehicleTypeId>
        <VehicleTypeName>Multipurpose Passenger Vehicle (MPV)</VehicleTypeName>
      </VehicleTypesForMakeIds>
    </Results>
  </Response>
`;
const TEST_URL = 'example';

describe('VehicleDataSource', () => {
  const httpService = {
    get: jest.fn(),
  };
  const config = {
    getOrThrow: jest.fn().mockReturnValue(TEST_URL),
  };
  let dataSource: VehicleDataSource;
  beforeAll(() => {
    // I prefer to create loggers in classes witnout DI, so had to do this in a test
    // to surpress logging errors
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VehicleDataSource,
        {
          provide: HttpService,
          useValue: httpService,
        },
        {
          provide: ConfigService,
          useValue: config,
        },
      ],
    }).compile();
    dataSource = module.get<VehicleDataSource>(VehicleDataSource);
  });

  it('fetches and parses all makes from the XML response', async () => {
    httpService.get.mockReturnValue(of({ data: ALL_MAKES_XML }));

    const result = await dataSource.fetchAllMakes();

    expect(httpService.get).toHaveBeenCalledWith(
      `${TEST_URL}/vehicles/getallmakes?format=XML`,
    );
    expect(result).toEqual([
      { Make_ID: 12858, Make_Name: '#1 ALPINE CUSTOMS' },
      { Make_ID: 4877, Make_Name: '1/OFF KUSTOMS, LLC' },
    ]);
  });

  it('normalizes a single-item result set into an array', async () => {
    httpService.get.mockReturnValue(of({ data: SINGLE_MAKE_XML }));

    const result = await dataSource.fetchAllMakes();

    expect(result).toEqual([
      { Make_ID: 12858, Make_Name: '#1 ALPINE CUSTOMS' },
    ]);
  });

  it('fetches and parses vehicle types for a given make id', async () => {
    httpService.get.mockReturnValue(of({ data: VEHICLE_TYPES_XML }));

    const result = await dataSource.fetchVehicleTypesForMake(440);

    expect(httpService.get).toHaveBeenCalledWith(
      `${TEST_URL}/vehicles/GetVehicleTypesForMakeId/440?format=xml`,
    );
    expect(result).toEqual([
      { VehicleTypeId: 2, VehicleTypeName: 'Passenger Car' },
      {
        VehicleTypeId: 7,
        VehicleTypeName: 'Multipurpose Passenger Vehicle (MPV)',
      },
    ]);
  });

  it('wraps network errors in a VehicleDataSourceError', async () => {
    const networkError = new Error('error');
    httpService.get.mockReturnValue(throwError(() => networkError));

    const promise = dataSource.fetchAllMakes();

    await expect(promise).rejects.toBeInstanceOf(VehicleDataSourceError);
    await expect(promise).rejects.toMatchObject({
      code: 'VEHICLE_DATA_SOURCE_ERROR',
      cause: networkError,
    });
  });

  it('wraps malformed XML in an XmlParseError', async () => {
    httpService.get.mockReturnValue(of({ data: '<Response><broken>' }));

    const promise = dataSource.fetchAllMakes();

    await expect(promise).rejects.toBeInstanceOf(XmlParseError);
    await expect(promise).rejects.toMatchObject({
      code: 'XML_PARSE_ERROR',
    });
  });

  it('wraps responses missing the expected result set in an XmlParseError', async () => {
    httpService.get.mockReturnValue(of({ data: EMPTY_RESULTS_XML }));

    const promise = dataSource.fetchAllMakes();

    await expect(promise).rejects.toBeInstanceOf(XmlParseError);
    await expect(promise).rejects.toMatchObject({
      code: 'XML_PARSE_ERROR',
    });
  });
});
