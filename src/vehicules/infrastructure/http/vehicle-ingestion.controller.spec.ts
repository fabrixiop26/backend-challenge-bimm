import { Test } from '@nestjs/testing';
import request from 'supertest';
import { INestApplication, Logger } from '@nestjs/common';
import { App } from 'supertest/types';
import { IngestVehicleDataService } from '@/vehicules/application/services/ingest-vehicle-data.service';
import { VehicleIngestionController } from './vehicle-ingestion.controller';

describe('VehicleIngestionController', () => {
  let app: INestApplication<App>;
  let ingestionService: { start: jest.Mock };

  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  beforeEach(async () => {
    ingestionService = { start: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      controllers: [VehicleIngestionController],
      providers: [
        { provide: IngestVehicleDataService, useValue: ingestionService },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('starts ingestion and responds 202 with queued status', async () => {
    ingestionService.start.mockResolvedValue(undefined);

    const response = await request(app.getHttpServer())
      .post('/internal/vehicles/ingestion')
      .expect(202);

    expect(ingestionService.start).toHaveBeenCalledTimes(1);
    expect(response.body).toEqual({ status: 'queued' });
  });

  it('propagates ingestion failures', async () => {
    ingestionService.start.mockRejectedValue(new Error('boom'));

    await request(app.getHttpServer())
      .post('/internal/vehicles/ingestion')
      .expect(500);
  });
});
