import {
  FindAllOptions,
  IMakeRepository,
} from '@/vehicules/domain/ports/make-repository.port';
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
  async saveAll(makes: MakeEntity[]): Promise<void> {
    await this.repository.save(makes);
  }
  async findAll(options?: FindAllOptions): Promise<MakeEntity[]> {
    const entities = await this.repository.find({
      take: options?.limit,
      skip: options?.offset,
    });
    return entities;
  }
  async findById(makeId: number): Promise<MakeEntity | null> {
    return this.repository.findOneBy({ makeId });
  }
  count(): Promise<number> {
    return this.repository.count();
  }
}
