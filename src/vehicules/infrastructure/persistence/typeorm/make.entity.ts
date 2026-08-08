import { Expose, Type } from 'class-transformer';
import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToMany,
  JoinTable,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { VehicleTypeEntity } from './vehicle-type.entity';

@Entity('makes')
export class MakeEntity {
  @PrimaryColumn({ name: 'id' })
  @Expose()
  makeId!: number;

  @Column({ name: 'name' })
  @Expose()
  makeName!: string;

  @ManyToMany(() => VehicleTypeEntity, (type) => type.makes, {
    cascade: ['insert', 'update'],
    onDelete: 'CASCADE',
  })
  @JoinTable({
    name: 'make_vehicle_types',
    joinColumn: { name: 'make_id' },
    inverseJoinColumn: { name: 'vehicle_type_id' },
  })
  @Expose()
  @Type(() => VehicleTypeEntity)
  vehicleTypes!: VehicleTypeEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
