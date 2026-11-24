
import { Entity, Column, Check } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';

@Entity('sources')
@Check('CHK_sources_reliability', '"reliability" BETWEEN 1 AND 5')
export class SourceEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
author?: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
publisher?: string | null;

  @Column({ type: 'int', nullable: true })
year?: number | null;

  @Column({ type: 'text', nullable: true })
url?: string | null;

  @Column({ name: 'source_type', type: 'varchar', length: 50 })
  sourceType!: string;

  @Column({ type: 'int' })
  reliability!: number;
}
