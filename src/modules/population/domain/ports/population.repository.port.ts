import type { PopulationRecord } from '../entities/population-record.entity';

export const POPULATION_REPOSITORY = Symbol(
  'POPULATION_REPOSITORY',
);

export interface PopulationRepositoryPort {
  findByVillageAndYears?(
    villageId: string,
    referenceYears: number[],
  ): Promise<PopulationRecord[]>;

  create(
    record: PopulationRecord,
  ): Promise<PopulationRecord>;

  findById(
    id: string,
  ): Promise<PopulationRecord | null>;

  findByVillage(
    villageId: string,
  ): Promise<PopulationRecord[]>;

  findByVillageAndYear(
    villageId: string,
    referenceYear: number,
  ): Promise<PopulationRecord[]>;

  exists(
    villageId: string,
    referenceYear: number,
    sourceId: string,
    excludeId?: string,
  ): Promise<boolean>;

  update(
    record: PopulationRecord,
    expectedVersion: number,
  ): Promise<boolean>;

  softDelete(
    id: string,
    expectedVersion: number,
  ): Promise<boolean>;
}