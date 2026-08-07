import { IsString, IsNotEmpty, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { VehicleTypeDTO } from './vehicle-type.dto';

export class MakeDTO {
  @IsString()
  @IsNotEmpty()
  makeId!: string;

  @IsString()
  @IsNotEmpty()
  makeName!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VehicleTypeDTO)
  vehicleTypes!: VehicleTypeDTO[];
}
