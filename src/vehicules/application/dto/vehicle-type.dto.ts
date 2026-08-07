import { IsNotEmpty, IsString } from 'class-validator';

export class VehicleTypeDTO {
  @IsString()
  @IsNotEmpty()
  typeId!: string;

  @IsString()
  @IsNotEmpty()
  typeName!: string;
}
