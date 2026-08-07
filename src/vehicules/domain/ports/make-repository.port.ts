import { MakeWithTypes } from '../entities/make.entity';

export const MAKE_REPOSITORY = Symbol('MAKE_REPOSITORY');

export interface FindAllOptions {
  limit?: number;
  offset?: number;
  search?: string;
}

export interface IMakeRepository {
  saveAll(makes: MakeWithTypes[]): Promise<void>;
  findAll(options?: FindAllOptions): Promise<MakeWithTypes[]>;
  findById(makeId: string): Promise<MakeWithTypes | null>;
  count(): Promise<number>;
}
