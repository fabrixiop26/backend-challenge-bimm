import { MakeEntity } from '@/vehicules/infrastructure/persistence/typeorm/make.entity';

export const MAKE_REPOSITORY = Symbol('MAKE_REPOSITORY');

export interface FindAllOptions {
  limit?: number;
  offset?: number;
  search?: string;
}

export interface IMakeRepository {
  saveAll(makes: MakeEntity[]): Promise<void>;
  findAll(options?: FindAllOptions): Promise<MakeEntity[]>;
  findById(makeId: number): Promise<MakeEntity | null>;
}
