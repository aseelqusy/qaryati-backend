import type { PopulationRepositoryPort } from '../../domain/ports/population.repository.port';

import type { SourceLookupPort } from '../../domain/ports/source-lookup.port';

import { PopulationStatus } from '../../domain/entities/population-status.enum';

import {
  PopulationConflictResolver,
  type PopulationCandidate,
} from '../../domain/services/population-conflict.resolver';

export interface PopulationJumpWarning {
  code: string;
  fromYear: number;
  toYear: number;
  growthPercentage: number;
  message: string;
}

export class PopulationJumpWarningService {
  static readonly THRESHOLD = 50;

  static async check(
    repository: PopulationRepositoryPort,
    sourceLookup: SourceLookupPort,
    villageId: string,
    referenceYear: number,
    value: number,
    excludeId?: string,
  ): Promise<PopulationJumpWarning[]> {
    const warnings: PopulationJumpWarning[] = [];

    const years = [
      referenceYear - 1,
      referenceYear + 1,
    ];

    const batchedRecords =
      repository.findByVillageAndYears
        ? await repository.findByVillageAndYears(
            villageId,
            years,
          )
        : undefined;

    for (const year of years) {
      const records = batchedRecords
        ? batchedRecords.filter(
            (record) =>
              record.toPrimitives().referenceYear === year,
          )
        : await repository.findByVillageAndYear(
            villageId,
            year,
          );

      const candidates: PopulationCandidate[] = [];

      for (const record of records) {
        const props = record.toPrimitives();

        if (
          props.id === excludeId ||
          props.status !== PopulationStatus.VERIFIED
        ) {
          continue;
        }

        const source =
          await sourceLookup.findById(props.sourceId);

        candidates.push({
          record,
          reliability: source?.reliability ?? 0,
        });
      }

      const resolution =
        PopulationConflictResolver.resolve(candidates);

      if (!resolution.primary) {
        continue;
      }

      const other =
        resolution.primary.record.toPrimitives();

      const previousValue =
        year < referenceYear ? other.value : value;

      const nextValue =
        year < referenceYear ? value : other.value;

      if (previousValue <= 0) {
        continue;
      }

      const percentage =
        ((nextValue - previousValue) /
          previousValue) * 100;

      if (
        Math.abs(percentage) >=
        this.THRESHOLD
      ) {
        warnings.push({
          code: 'POPULATION_JUMP_WARNING',
          fromYear: Math.min(year, referenceYear),
          toYear: Math.max(year, referenceYear),
          growthPercentage:
            Number(percentage.toFixed(2)),
          message:
            'Unusual population change requires verifier review',
        });
      }
    }

    return warnings;
  }
}