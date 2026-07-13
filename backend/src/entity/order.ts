import { Provide } from '@midwayjs/core';
import {
  Column, PrimaryGeneratedColumn, CreateDateColumn,
  ManyToOne, JoinColumn, Entity, Index,
} from 'typeorm';
import { User } from './user';
import { Product } from './product';

@Provide()
@Entity('order')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'buyerId' })
  buyer: User;

  @Column()
  buyerId: number;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ unique: true })
  @Index({ unique: true })
  productId: number;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: 'pending' | 'completed' | 'cancelled';

  @CreateDateColumn()
  createdAt: Date;
}