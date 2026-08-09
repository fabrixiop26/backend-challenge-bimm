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

  it('starts ingestion with the default limit and responds 202 with the job id', async () => {
    ingestionService.start.mockResolvedValue({ id: 123 });

    const response = await request(app.getHttpServer())
      .post('/internal/vehicles/ingestion')
      .expect(202);

    expect(ingestionService.start).toHaveBeenCalledTimes(1);
    expect(ingestionService.start).toHaveBeenCalledWith(10);
    expect(response.body).toEqual({ jobId: 123, status: 'queued' });
  });

  it('passes a custom limit through the query param', async () => {
    ingestionService.start.mockResolvedValue({ id: 123 });

    await request(app.getHttpServer())
      .post('/internal/vehicles/ingestion?limit=5')
      .expect(202);

    expect(ingestionService.start).toHaveBeenCalledWith(5);
  });

  it('rejects a non-numeric limit with 400', async () => {
    await request(app.getHttpServer())
      .post('/internal/vehicles/ingestion?limit=abc')
      .expect(400);

    expect(ingestionService.start).not.toHaveBeenCalled();
  });

  it('propagates ingestion failures', async () => {
    ingestionService.start.mockRejectedValue(new Error('boom'));

    await request(app.getHttpServer())
      .post('/internal/vehicles/ingestion')
      .expect(500);
  });
});
