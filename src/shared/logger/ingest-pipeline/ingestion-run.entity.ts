import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

const statuses = [
  'PENDING',
  'RUNNING',
  'PAUSED',
  'FAILED',
  'COMPLETED',
] as const;

@Entity()
export class IngestionRun {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  source!: string;

  @Column({ type: 'enum', enum: statuses, default: 'PENDING' })
  status!: (typeof statuses)[number];

  @Column({ nullable: true })
  cursor!: string | null; // Where it is

  @Column({ default: 0 })
  totalItems!: number;

  @Column({ default: 0 })
  completedItems!: number;

  @Column({ default: 0 })
  failedItems!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ nullable: true })
  pausedAt!: Date | null;

  @Column({ nullable: true })
  completedAt!: Date | null;
}
