import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { IngestVehicleDataService } from '@/vehicules/application/services/ingest-vehicle-data.service';

@Controller('internal/vehicles')
export class VehicleIngestionController {
  constructor(private readonly ingestionService: IngestVehicleDataService) {}

  @Post('ingestion')
  @HttpCode(HttpStatus.ACCEPTED)
  async triggerIngestion() {
    await this.ingestionService.start();

    return {
      status: 'queued',
    };
  }
}
