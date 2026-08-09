import { ArgsType, Field, Int } from '@nestjs/graphql';
import { Min, Max } from 'class-validator';

@ArgsType()
export class PaginationArgs {
  @Field(() => Int, {
    nullable: true,
    defaultValue: 25,
    description: 'Max results to return (1-100)',
  })
  @Min(1)
  @Max(100)
  limit?: number;

  @Field(() => Int, {
    nullable: true,
    defaultValue: 0,
    description: 'Number of results to skip',
  })
  @Min(0)
  offset?: number;
}
