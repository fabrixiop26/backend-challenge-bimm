import {
  FindAllOptions,
  IVehicleTypeRepository,
} from '@/vehicules/domain/ports/vehicle-type-repository.port';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { VehicleTypeEntity } from './vehicle-type.entity';
import { FindOptionsWhere, In, Repository } from 'typeorm';
import { VehicleTypeWithMakeId } from '@/vehicules/domain/entities/vehicle-type';

@Injectable()
export class VehicleTypeRepository implements IVehicleTypeRepository {
  constructor(
    @InjectRepository(VehicleTypeEntity)
    private readonly repository: Repository<VehicleTypeEntity>,
  ) {}
  async saveAll(vehicleTypes: VehicleTypeWithMakeId[]): Promise<void> {
    await this.repository.save(vehicleTypes);
  }
  async findAll(options?: FindAllOptions): Promise<VehicleTypeWithMakeId[]> {
    const whereConditions: FindOptionsWhere<VehicleTypeEntity> = {};
    if (options?.makeIdOrIds) {
      const ids = Array.isArray(options.makeIdOrIds)
        ? options.makeIdOrIds
        : [options.makeIdOrIds];
      whereConditions.makeId = In(ids);
    }
    return this.repository.find({
      take: options?.limit,
      skip: options?.offset,
      where: whereConditions,
    });
  }
  async findById(id: number): Promise<VehicleTypeWithMakeId | null> {
    const entity = await this.repository.findOneBy({ typeId: id });
    return entity;
  }
  count(): Promise<number> {
    return this.repository.count();
  }
}
