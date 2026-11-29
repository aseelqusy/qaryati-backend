import type { EntityManager } from 'typeorm';

export const LANDMARKS_REPOSITORY = Symbol('LANDMARKS_REPOSITORY');

export type LandmarkStatus = 'pending' | 'verified' | 'rejected';

export type LandmarkLocation = {
  longitude: number;
  latitude: number;
};

export type LandmarkRecord = {
  id: string;
  villageId: string;
  name: string;
  category: string;
  description: string | null;
  sourceId: string | null;
  status: LandmarkStatus;
  location: LandmarkLocation | null;
  createdBy: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

export type FindLandmarksOptions = {
  /** Staff roles may read pending and rejected rows; everyone else sees verified rows only. */
  includeUnverified: boolean;
  limit: number;
  offset: number;
};

export type LandmarkWriteData = {
  name: string;
  category: string;
  description: string | null;
  sourceId: string | null;
  /** `null` stores no point on create and clears the stored point on update. */
  location: LandmarkLocation | null;
};

export interface LandmarksRepository {
  findByVillage(
    villageId: string,
    options: FindLandmarksOptions,
  ): Promise<LandmarkRecord[]>;

  findByIdForUpdate(
    id: string,
    manager: EntityManager,
  ): Promise<LandmarkRecord | null>;

  create(
    villageId: string,
    data: LandmarkWriteData,
    createdBy: string,
    manager: EntityManager,
  ): Promise<LandmarkRecord>;

  update(
    id: string,
    data: LandmarkWriteData,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<LandmarkRecord | null>;

  review(
    id: string,
    status: 'verified' | 'rejected',
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<LandmarkRecord | null>;

  softDelete(
    id: string,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<boolean>;
}
