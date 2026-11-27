import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageEntity } from '../entities/village.entity';
import {
  VillageRelationEntity,
  VillageRelationType,
} from '../entities/village-relation.entity';
import { IVillageRelationsRepository } from './village-relations.repository.interface';

@Injectable()
export class TypeOrmVillageRelationsRepository
  implements IVillageRelationsRepository
{
  constructor(
    @InjectRepository(VillageRelationEntity)
    private readonly relationRepo: Repository<VillageRelationEntity>,
    @InjectRepository(VillageEntity)
    private readonly villageRepo: Repository<VillageEntity>,
  ) {}

  async villageExists(id: string): Promise<boolean> {
    const count = await this.villageRepo.count({ where: { id } });
    return count > 0;
  }

  findByVillageId(
    villageId: string,
    relationType?: VillageRelationType,
  ): Promise<VillageRelationEntity[]> {
    return this.relationRepo.find({
      where: relationType ? { villageId, relationType } : { villageId },
      order: { distanceKm: 'ASC', createdAt: 'ASC' },
    });
  }

  findById(id: string): Promise<VillageRelationEntity | null> {
    return this.relationRepo.findOne({ where: { id } });
  }

  findDuplicate(
    villageId: string,
    relatedVillageId: string,
    relationType: VillageRelationType,
  ): Promise<VillageRelationEntity | null> {
    return this.relationRepo.findOne({
      where: { villageId, relatedVillageId, relationType },
    });
  }

  create(data: Partial<VillageRelationEntity>): Promise<VillageRelationEntity> {
    const entity = this.relationRepo.create(data);
    return this.relationRepo.save(entity);
  }

  save(entity: VillageRelationEntity): Promise<VillageRelationEntity> {
    return this.relationRepo.save(entity);
  }

  async delete(id: string): Promise<void> {
    await this.relationRepo.delete(id);
  }
}