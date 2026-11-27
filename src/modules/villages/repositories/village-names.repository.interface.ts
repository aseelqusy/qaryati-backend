import {
  VillageNameEntity,
  VillageNameType,
} from '../entities/village-name.entity';

export const VILLAGE_NAMES_REPOSITORY = Symbol('VILLAGE_NAMES_REPOSITORY');

export interface IVillageNamesRepository {
  villageExists(id: string): Promise<boolean>;
  sourceExists(id: string): Promise<boolean>;
  findByVillageId(
    villageId: string,
    nameType?: VillageNameType,
  ): Promise<VillageNameEntity[]>;
  findById(id: string): Promise<VillageNameEntity | null>;
  findDuplicate(
    villageId: string,
    name: string,
    nameType: VillageNameType,
  ): Promise<VillageNameEntity | null>;
  create(data: Partial<VillageNameEntity>): Promise<VillageNameEntity>;
  save(entity: VillageNameEntity): Promise<VillageNameEntity>;
  delete(id: string): Promise<void>;
}