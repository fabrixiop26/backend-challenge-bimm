import { Expose } from 'class-transformer';
import {
  Entity,
  Column,
  ManyToOne,
  Index,
  JoinColumn,
  PrimaryColumn,
} from 'typeorm';
import { MakeEntity } from './make.entity';

@Entity('vehicle_types')
@Index(['typeId', 'make'])
export class VehicleTypeEntity {
  @PrimaryColumn({ name: 'id' })
  @Expose()
  typeId!: number;

  @Column({ name: 'name' })
  @Expose()
  typeName!: string;

  @Column({ name: 'make_id' })
  @Expose()
  makeId!: number;

  @ManyToOne(() => MakeEntity, (make) => make.vehicleTypes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'make_id' })
  make!: MakeEntity;
}
