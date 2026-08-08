import { plainToInstance } from 'class-transformer';
import { Make, MakeWithTypes } from '@/vehicules/domain/entities/make';
import { MakeEntity } from '@/vehicules/infrastructure/persistence/typeorm/make.entity';

export function toEntity(make: Make): MakeEntity {
  const entity = plainToInstance(MakeEntity, make, {
    excludeExtraneousValues: true,
  });
  return entity;
}

export function toDomain(entity: MakeEntity): MakeWithTypes {
  return {
    makeId: entity.makeId,
    makeName: entity.makeName,
    vehicleTypes: (entity.vehicleTypes ?? []).map((type) => ({
      typeId: type.typeId,
      typeName: type.typeName,
    })),
  };
}
