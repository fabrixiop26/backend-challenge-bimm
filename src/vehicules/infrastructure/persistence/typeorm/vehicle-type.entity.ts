import { Expose } from 'class-transformer';
import { Column, Entity, ManyToMany, PrimaryColumn } from 'typeorm';
import { MakeEntity } from './make.entity';

@Entity('vehicle_types')
export class VehicleTypeEntity {
  @PrimaryColumn({ name: 'id' })
  @Expose()
  typeId!: number;

  @Column({ name: 'name' })
  @Expose()
  typeName!: string;

  @ManyToMany(() => MakeEntity, (make) => make.vehicleTypes, {
    onDelete: 'CASCADE',
  })
  makes?: MakeEntity[];
}
