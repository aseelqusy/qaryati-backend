import { PopulationRecord } from '../entities/population-record.entity';

import { PopulationStatus } from '../entities/population-status.enum';

export interface PopulationCandidate {
  record: PopulationRecord;
  reliability: number;
}

export interface PopulationResolution {
  primary: PopulationCandidate | null;
  alternatives: PopulationCandidate[];
  hasAlternatives: boolean;
}

export class PopulationConflictResolver {
  static resolve(
    candidates: PopulationCandidate[],
  ): PopulationResolution {
    const sorted = [...candidates].sort((a, b) => {
      const first = a.record.toPrimitives();
      const second = b.record.toPrimitives();

      const firstVerified =
        first.status === PopulationStatus.VERIFIED ? 1 : 0;

      const secondVerified =
        second.status === PopulationStatus.VERIFIED ? 1 : 0;

      if (firstVerified !== secondVerified) {
        return secondVerified - firstVerified;
      }

      if (a.reliability !== b.reliability) {
        return b.reliability - a.reliability;
      }

      const firstTime =
        first.updatedAt?.getTime() ?? 0;

      const secondTime =
        second.updatedAt?.getTime() ?? 0;

      if (firstTime !== secondTime) {
        return secondTime - firstTime;
      }

      return first.id.localeCompare(second.id);
    });

    const primary =
      sorted.find(
        (candidate) =>
          candidate.record.toPrimitives().status ===
          PopulationStatus.VERIFIED,
      ) ?? null;

    const alternatives = sorted.filter(
      (candidate) => candidate !== primary,
    );

    return {
      primary,
      alternatives,
      hasAlternatives:
        primary !== null
          ? alternatives.length > 0
          : alternatives.length > 1,
    };
  }
}