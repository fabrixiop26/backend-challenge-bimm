import { Field, ID, ObjectType } from '@nestjs/graphql';
import { VehicleTypeGql } from './vehicle-type.type';

@ObjectType('Make')
export class MakeGql {
  @Field(() => ID)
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
