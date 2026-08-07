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
  @PrimaryColumn({ name: 'make_id' })
  makeId!: string;

  @Column({ name: 'make_name' })
  makeName!: string;

  @OneToMany(() => VehicleTypeEntity, (type) => type.make, { cascade: true })
  vehicleTypes!: VehicleTypeEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
