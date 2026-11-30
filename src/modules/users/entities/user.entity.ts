

import {Entity, Column} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';

@Entity({name: 'users'})
export class UserEntity extends BaseEntity{

    @Column({ type: 'varchar' , length: 255 , unique:true})
    email: string;

    @Column({ name: 'password_hash' , type: 'text'})
    passwordHash : string;


    @Column({
  type: 'enum',
  enum: ['viewer', 'editor', 'verifier', 'admin'],
  default: 'viewer',
})
role: 'viewer' | 'editor' | 'verifier' | 'admin';

@Column({
  name: 'is_active',
  type: 'boolean',
  default: true,
})
isActive: boolean;




}
