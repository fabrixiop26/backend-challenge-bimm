import { MakeWithTypes } from '@/vehicules/domain/entities/make';
import {
  FindAllOptions,
  IMakeRepository,
} from '@/vehicules/domain/ports/make-repository.port';
import {
  toDomain,
  toEntity,
} from '@/vehicules/infrastructure/transform/typeorm';
import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { MakeEntity } from './make.entity';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class MakeRepository implements IMakeRepository {
  constructor(
    @InjectRepository(MakeEntity)
    private readonly repository: Repository<MakeEntity>,
  ) {}
  async saveAll(makes: MakeWithTypes[]): Promise<void> {
    await this.repository.save(makes.map(toEntity));
  }
  async findAll(options?: FindAllOptions): Promise<MakeWithTypes[]> {
    const entities = await this.repository.find({
      take: options?.limit,
      skip: options?.offset,
    });
    return entities.map(toDomain);
  }
  async findById(makeId: number): Promise<MakeWithTypes | null> {
    const entity = await this.repository.findOneBy({ makeId });
    return entity ? toDomain(entity) : null;
  }
  count(): Promise<number> {
    return this.repository.count();
  }
}
