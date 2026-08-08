import { Field, Int, ObjectType } from '@nestjs/graphql';
import { VehicleTypeGql } from './vehicle-type.type';

@ObjectType('Make')
export class MakeGql {
  @Field(() => Int)
  makeId!: number;

  @Field()
  makeName!: string;

  @Field(() => [VehicleTypeGql], { defaultValue: [] })
  vehicleTypes!: VehicleTypeGql[];

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}
