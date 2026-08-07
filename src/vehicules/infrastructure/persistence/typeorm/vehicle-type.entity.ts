import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  Index,
  JoinColumn,
} from 'typeorm';
import { MakeEntity } from './make.entity';

@Entity('vehicle_types')
@Index(['typeId', 'make'])
export class VehicleTypeEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'type_id' })
  typeId!: string;

  @Column({ name: 'type_name' })
  typeName!: string;

  @ManyToOne(() => MakeEntity, (make) => make.vehicleTypes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'make_id' })
  make!: MakeEntity;
}
