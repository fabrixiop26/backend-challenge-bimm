import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('VehicleType', {
  description: 'Vehicle type as published by the NHTSA vPIC API',
})
export class VehicleTypeGql {
  @Field(() => Int, { description: 'NHTSA VehicleTypeId' })
  typeId!: number;

  @Field({ description: 'NHTSA VehicleTypeName' })
  typeName!: string;
}
