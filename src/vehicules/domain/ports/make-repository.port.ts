import { Make, MakeWithTypes } from '../entities/make';

export const MAKE_REPOSITORY = Symbol('MAKE_REPOSITORY');

export interface FindAllOptions {
  limit?: number;
  offset?: number;
  search?: string;
}

export interface IMakeRepository {
  saveAll(makes: Make[]): Promise<void>;
  findAll(options?: FindAllOptions): Promise<Make[]>;
  findById(makeId: number): Promise<MakeWithTypes | null>;
  count(): Promise<number>;
}
