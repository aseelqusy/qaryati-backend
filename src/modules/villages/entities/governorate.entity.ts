import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { MunicipalityEntity } from './municipality.entity';

@Entity('governorates')
export class GovernorateEntity extends BaseEntity {
  @Column({ name: 'name_ar', type: 'varchar', unique: true })
  nameAr: string;

  @Column({ name: 'name_en', type: 'varchar', unique: true })
  nameEn: string;

  @OneToMany(() => MunicipalityEntity, (municipality) => municipality.governorate)
  municipalities: MunicipalityEntity[];
}