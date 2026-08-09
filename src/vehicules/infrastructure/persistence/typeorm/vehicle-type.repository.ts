import {
  FindAllOptions,
  IVehicleTypeRepository,
} from '@/vehicules/domain/ports/vehicle-type-repository.port';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { VehicleTypeEntity } from './vehicle-type.entity';
import { MakeEntity } from './make.entity';
import { Repository } from 'typeorm';
import {
  VehicleType,
  VehicleTypeWithMakeId,
} from '@/vehicules/domain/entities/vehicle-type';

@Injectable()
export class VehicleTypeRepository implements IVehicleTypeRepository {
  constructor(
    @InjectRepository(VehicleTypeEntity)
    private readonly repository: Repository<VehicleTypeEntity>,
    @InjectRepository(MakeEntity)
    private readonly makeRepository: Repository<MakeEntity>,
  ) {}
  async saveForMake(makeId: number, types: VehicleType[]): Promise<void> {
    await this.repository.upsert(types, ['typeId']);
    await this.makeRepository
      .createQueryBuilder()
      .insert()
      .into('make_vehicle_types')
      .values(
        types.map((type) => ({
          make_id: makeId,
          vehicle_type_id: type.typeId,
        })),
      )
      .orIgnore()
      .execute();
  }
  async findAll(options?: FindAllOptions): Promise<VehicleType[]> {
    return this.repository.find({
      take: options?.limit,
      skip: options?.offset,
    });
  }
  async findById(id: number): Promise<VehicleType | null> {
    return this.repository.findOneBy({ typeId: id });
  }
  async findForMake(
    makeIdOrIds: number | number[],
  ): Promise<VehicleTypeWithMakeId[]> {
    const ids = Array.isArray(makeIdOrIds) ? makeIdOrIds : [makeIdOrIds];
    if (!ids.length) {
      return [];
    }
    const makes = await this.makeRepository
      .createQueryBuilder('make')
      .innerJoinAndSelect('make.vehicleTypes', 'vehicleType')
      // sqlite thing
      .where('make.id IN (:...ids)', { ids })
      .getMany();

    return makes.flatMap((make) =>
      (make.vehicleTypes || []).map((vehicleType) => ({
        makeId: make.makeId,
        ...vehicleType,
      })),
    );
  }
  count(): Promise<number> {
    return this.repository.count();
  }
}
