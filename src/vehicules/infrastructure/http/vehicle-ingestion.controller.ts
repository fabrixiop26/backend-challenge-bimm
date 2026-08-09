import {
  Controller,
  DefaultValuePipe,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { IngestVehicleDataService } from '@/vehicules/application/services/ingest-vehicle-data.service';

@Controller('internal/vehicles')
export class VehicleIngestionController {
  constructor(private readonly ingestionService: IngestVehicleDataService) {}

  @Post('ingestion')
  @HttpCode(HttpStatus.ACCEPTED)
  async triggerIngestion(
    @Query(
      'limit',
      new DefaultValuePipe(10),
      new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST }),
    )
    limit: number,
  ) {
    const job = await this.ingestionService.start(limit);

    return {
      jobId: job.id,
      status: 'queued',
    };
  }
}
