import type { EntityManager } from 'typeorm';
import type { HeritageItemType } from '../dto/create-heritage-item.dto';

export const HERITAGE_ITEMS_REPOSITORY = Symbol('HERITAGE_ITEMS_REPOSITORY');

export type HeritageItemRecord = {
  id: string;
  villageId: string;
  type: HeritageItemType;
  name: string;
  description: string | null;
  sourceId: string | null;
  createdBy: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

export type FindHeritageItemsOptions = {
  limit: number;
  offset: number;
};

export type HeritageItemWriteData = {
  type: HeritageItemType;
  name: string;
  description: string | null;
  sourceId: string | null;
};

export interface HeritageItemsRepository {
  findByVillage(
    villageId: string,
    options: FindHeritageItemsOptions,
  ): Promise<HeritageItemRecord[]>;

  findByIdForUpdate(
    id: string,
    manager: EntityManager,
  ): Promise<HeritageItemRecord | null>;

  create(
    villageId: string,
    data: HeritageItemWriteData,
    createdBy: string,
    manager: EntityManager,
  ): Promise<HeritageItemRecord>;

  update(
    id: string,
    data: HeritageItemWriteData,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<HeritageItemRecord | null>;

  softDelete(
    id: string,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<boolean>;
}
