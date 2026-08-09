import {
  Args,
  Int,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { MakeGql } from './make.type';
import { Inject } from '@nestjs/common';
import {
  type IMakeRepository,
  MAKE_REPOSITORY,
} from '@/vehicules/domain/ports/make-repository.port';
import { PaginationArgs } from './pagination.type';
import { VehicleTypeGql } from './vehicle-type.type';
import { Loader } from '@strv/nestjs-dataloader';
import {
  type MakeVehicleTypeLoader,
  MakeVehicleTypeLoaderFactory,
} from './make-vehicle-type.loader';

@Resolver(MakeGql)
export class MakeResolver {
  constructor(
    @Inject(MAKE_REPOSITORY) private readonly repository: IMakeRepository,
  ) {}
  @Query(() => [MakeGql], {
    description: 'Paginated list of makes',
  })
  makes(@Args() args: PaginationArgs) {
    return this.repository.findAll(args);
  }
  @Query(() => MakeGql, {
    nullable: true,
    description: 'Single make by id',
  })
  make(@Args('id', { type: () => Int }) id: number) {
    return this.repository.findById(id);
  }
  @ResolveField(() => [VehicleTypeGql], {
    description: 'Vehicle types of this maker',
  })
  async vehicleTypes(
    @Parent() make: MakeGql,
    @Loader(MakeVehicleTypeLoaderFactory) loader: MakeVehicleTypeLoader,
  ): Promise<VehicleTypeGql[]> {
    const vehicleTypes = await loader.load(make.makeId);
    return vehicleTypes?.values || [];
  }
}
