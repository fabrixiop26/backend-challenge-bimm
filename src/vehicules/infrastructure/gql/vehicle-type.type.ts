import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('VehicleType')
export class VehicleTypeGql {
  @Field(() => Int)
  typeId!: number;

  @Field()
  typeName!: string;
}
