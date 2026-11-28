import type { EntityManager } from 'typeorm';

export const HISTORICAL_EVENTS_REPOSITORY = Symbol(
  'HISTORICAL_EVENTS_REPOSITORY',
);

export type HistoricalEventStatus = 'pending' | 'verified' | 'rejected';

export type HistoricalEventRecord = {
  id: string;
  villageId: string;
  title: string;
  description: string | null;
  eventYear: number | null;
  sourceId: string;
  status: HistoricalEventStatus;
  createdBy: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

export type FindHistoricalEventsOptions = {
  /** Staff roles may read pending and rejected rows; everyone else sees verified rows only. */
  includeUnverified: boolean;
  limit: number;
  offset: number;
};

export type CreateHistoricalEventData = {
  villageId: string;
  title: string;
  description: string | null;
  eventYear: number | null;
  sourceId: string;
  createdBy: string;
};

export type UpdateHistoricalEventData = {
  title: string;
  description: string | null;
  eventYear: number | null;
  sourceId: string;
  status: HistoricalEventStatus;
};

export interface HistoricalEventsRepository {
  findByVillage(
    villageId: string,
    options: FindHistoricalEventsOptions,
  ): Promise<HistoricalEventRecord[]>;

  findById(
    id: string,
    manager?: EntityManager,
  ): Promise<HistoricalEventRecord | null>;

  findByIdForUpdate(
    id: string,
    manager: EntityManager,
  ): Promise<HistoricalEventRecord | null>;

  create(
    data: CreateHistoricalEventData,
    manager: EntityManager,
  ): Promise<HistoricalEventRecord>;

  update(
    id: string,
    data: UpdateHistoricalEventData,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<HistoricalEventRecord | null>;

  review(
    id: string,
    status: 'verified' | 'rejected',
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<HistoricalEventRecord | null>;

  softDelete(
    id: string,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<boolean>;
}
