import type { EntityManager } from 'typeorm';
import {
  VillageRelationEntity,
  VillageRelationType,
} from '../entities/village-relation.entity';

export const VILLAGE_RELATIONS_REPOSITORY = Symbol(
  'VILLAGE_RELATIONS_REPOSITORY',
);

export interface IVillageRelationsRepository {
  villageExists(id: string): Promise<boolean>;
  findByVillageId(
    villageId: string,
    relationType?: VillageRelationType,
  ): Promise<VillageRelationEntity[]>;
  findById(id: string): Promise<VillageRelationEntity | null>;
  findDuplicate(
    villageId: string,
    relatedVillageId: string,
    relationType: VillageRelationType,
  ): Promise<VillageRelationEntity | null>;
  create(
    data: Partial<VillageRelationEntity>,
    manager?: EntityManager,
  ): Promise<VillageRelationEntity>;
  save(
    entity: VillageRelationEntity,
    manager?: EntityManager,
  ): Promise<VillageRelationEntity>;
  delete(id: string, manager?: EntityManager): Promise<void>;
}