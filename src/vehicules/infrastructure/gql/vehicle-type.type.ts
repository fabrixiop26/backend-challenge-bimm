import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { MakeGql } from './make.type';

@ObjectType('VehicleType')
export class VehicleTypeGql {
  @Field(() => ID)
  typeId!: number;

  @Field()
  typeName!: string;

  @Field(() => Int)
  makeId!: number;

  @Field(() => MakeGql, { nullable: true })
  make?: MakeGql;
}
