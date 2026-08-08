import {
  FindAllOptions,
  IVehicleTypeRepository,
} from '@/vehicules/domain/ports/vehicle-type-repository.port';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { VehicleTypeEntity } from './vehicle-type.entity';
import { Repository } from 'typeorm';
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
    const entities = await this.repository.find({
      take: options?.limit,
      skip: options?.offset,
    });
    return entities;
  }
  async findById(id: number): Promise<VehicleTypeWithMakeId | null> {
    const entity = await this.repository.findOneBy({ typeId: id });
    return entity;
  }
  count(): Promise<number> {
    return this.repository.count();
  }
}
