/* eslint-disable @typescript-eslint/unbound-method */
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { INestApplication } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { Test } from '@nestjs/testing';
import { DataloaderModule } from '@strv/nestjs-dataloader';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  IMakeRepository,
  MAKE_REPOSITORY,
} from '@/vehicules/domain/ports/make-repository.port';
import {
  IVehicleTypeRepository,
  VEHICLE_TYPE_REPOSITORY,
} from '@/vehicules/domain/ports/vehicle-type-repository.port';
import { MakeVehicleTypeLoaderFactory } from '@/vehicules/infrastructure/gql/make-vehicle-type.loader';
import { MakeResolver } from '@/vehicules/infrastructure/gql/make.resolver';
import {
  MakeFactory,
  MakeWithTypesFactory,
  VehicleTypeFactory,
} from '../helpers/factories';

interface VehicleTypeResponse {
  typeId: string;
  typeName: string;
}

interface MakeResponse {
  makeId: string;
  makeName: string;
  vehicleTypes: VehicleTypeResponse[];
}

interface GraphQLResponse {
  data?: {
    makes?: MakeResponse[];
    make?: MakeResponse;
  };
  errors?: unknown[];
}

const MAKES_QUERY = `
  query Makes($limit: Int, $offset: Int) {
    makes(limit: $limit, offset: $offset) {
      makeId
      makeName
      vehicleTypes {
        typeId
        typeName
      }
    }
  }
`;

const MAKE_QUERY = `
  query Make($id: Int!) {
    make(id: $id) {
      makeId
      makeName
      vehicleTypes {
        typeId
        typeName
      }
    }
  }
`;

export const createMockMakeRepository = (): jest.Mocked<IMakeRepository> => ({
  saveAll: jest.fn(),
  findAll: jest.fn(),
  findById: jest.fn(),
  count: jest.fn(),
});

export const createMockVehicleRepository =
  (): jest.Mocked<IVehicleTypeRepository> => ({
    saveForMake: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    findForMake: jest.fn(),
    count: jest.fn(),
  });

describe('GraphQL API (dataloader batching)', () => {
  let app: INestApplication<App>;
  let makeRepo: jest.Mocked<IMakeRepository>;

  let vehicleTypeRepo: jest.Mocked<IVehicleTypeRepository>;

  beforeEach(async () => {
    makeRepo = createMockMakeRepository();
    vehicleTypeRepo = createMockVehicleRepository();
    const moduleRef = await Test.createTestingModule({
      imports: [
        GraphQLModule.forRoot<ApolloDriverConfig>({
          driver: ApolloDriver,
          autoSchemaFile: true,
          sortSchema: true,
        }),
        DataloaderModule.forRoot(),
      ],
      providers: [
        { provide: MAKE_REPOSITORY, useValue: makeRepo },
        { provide: VEHICLE_TYPE_REPOSITORY, useValue: vehicleTypeRepo },
        MakeVehicleTypeLoaderFactory,
        MakeResolver,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.resetAllMocks();
  });
  // This test is to ensure that we don't have a N+1 problem
  it('batches vehicle types into a single query for many makes', async () => {
    makeRepo.findAll.mockResolvedValueOnce([
      MakeFactory.build(),
      MakeFactory.build(),
    ]);
    vehicleTypeRepo.findForMake.mockResolvedValueOnce([
      VehicleTypeFactory.buildForMake(1),
      VehicleTypeFactory.buildForMake(1),
    ]);
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: MAKES_QUERY, variables: { limit: 5, offset: 0 } })
      .expect(200);

    const body = response.body as GraphQLResponse;
    expect(body.errors).toBeUndefined();
    const makes = body.data!.makes!;
    expect(makes).toHaveLength(2);

    expect(makeRepo.findAll).toHaveBeenCalledTimes(1);
    expect(makeRepo.findAll).toHaveBeenCalledWith({ limit: 5, offset: 0 });
    // This ensures only called once
    expect(vehicleTypeRepo.findForMake).toHaveBeenCalledTimes(1);
  });

  it('resolves vehicle types for a single make through the loader', async () => {
    const make = MakeWithTypesFactory.build();
    makeRepo.findById.mockResolvedValueOnce(make);
    vehicleTypeRepo.findForMake.mockResolvedValueOnce([
      VehicleTypeFactory.buildForMake(make.makeId),
      VehicleTypeFactory.buildForMake(make.makeId),
    ]);
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: MAKE_QUERY, variables: { id: make.makeId } })
      .expect(200);

    const body = response.body as GraphQLResponse;
    expect(body.errors).toBeUndefined();
    const data = body.data!;
    expect(data.make!.makeId).toBe(make.makeId);
    expect(data.make!.vehicleTypes).toHaveLength(2);

    expect(makeRepo.findById).toHaveBeenCalledWith(make.makeId);
    expect(vehicleTypeRepo.findForMake).toHaveBeenCalledTimes(1);
    expect(vehicleTypeRepo.findForMake).toHaveBeenCalledWith([make.makeId]);
  });
});
