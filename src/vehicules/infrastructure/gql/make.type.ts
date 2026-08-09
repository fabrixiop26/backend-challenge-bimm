import { Field, Int, ObjectType } from '@nestjs/graphql';
import { VehicleTypeGql } from './vehicle-type.type';

@ObjectType('Make', {
  description: 'Vehicle make as published by the NHTSA vPIC API',
})
export class MakeGql {
  @Field(() => Int, { description: 'NHTSA Make_ID' })
  makeId!: number;

  @Field({ description: 'NHTSA Make_Name' })
  makeName!: string;

  @Field(() => [VehicleTypeGql], {
    defaultValue: [],
    description: 'Vehicle types available for this make',
  })
  vehicleTypes!: VehicleTypeGql[];
}
