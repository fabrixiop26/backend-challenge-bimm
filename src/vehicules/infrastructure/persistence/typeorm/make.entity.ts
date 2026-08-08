import { Expose, Type } from 'class-transformer';
import {
  Entity,
  PrimaryColumn,
  Column,
  OneToMany,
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

  @OneToMany(() => VehicleTypeEntity, (type) => type.make, { cascade: true })
  @Expose()
  @Type(() => VehicleTypeEntity)
  vehicleTypes!: VehicleTypeEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
