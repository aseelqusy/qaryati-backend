import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { GovernorateEntity } from './governorate.entity';

@Entity('municipalities')
export class MunicipalityEntity extends BaseEntity {
  @Column({ name: 'governorate_id', type: 'uuid' })
  governorateId: string;

  @ManyToOne(() => GovernorateEntity, (governorate) => governorate.municipalities, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'governorate_id' })
  governorate: GovernorateEntity;

  @Column({ name: 'name_ar', type: 'varchar' })
  nameAr: string;

  @Column({ name: 'name_en', type: 'varchar' })
  nameEn: string;
}