import {
  Injectable,
  Inject,
  NotFoundException,
} from '@nestjs/common';

import {
  POPULATION_REPOSITORY,
  type PopulationRepositoryPort,
} from '../../domain/ports/population.repository.port';

import {
  VILLAGE_LOOKUP,
  type VillageLookupPort,
} from '../../domain/ports/village-lookup.port';

import {
  SOURCE_LOOKUP,
  type SourceLookupPort,
} from '../../domain/ports/source-lookup.port';

import { PopulationStatus } from '../../domain/entities/population-status.enum';

import {
  PopulationConflictResolver,
  type PopulationCandidate,
} from '../../domain/services/population-conflict.resolver';

@Injectable()
export class ReadPopulationUseCase {
  constructor(
    @Inject(POPULATION_REPOSITORY)
    private readonly repository: PopulationRepositoryPort,

    @Inject(VILLAGE_LOOKUP)
    private readonly villageLookup: VillageLookupPort,

    @Inject(SOURCE_LOOKUP)
    private readonly sourceLookup: SourceLookupPort,
  ) {}

  async execute(
    villageId: string,
    role: 'viewer' | 'editor' | 'verifier' | 'admin' = 'viewer',
  ) {
    const villageExists =
      await this.villageLookup.exists(villageId);

    if (!villageExists) {
      throw new NotFoundException('Village not found');
    }

    const records =
      await this.repository.findByVillage(villageId);

    const canReview =
      role === 'editor' ||
      role === 'verifier' ||
      role === 'admin';

    const visibleRecords = records.filter((record) => {
      return (
        canReview ||
        record.toPrimitives().status ===
          PopulationStatus.VERIFIED
      );
    });

    const groups = new Map<
      number,
      PopulationCandidate[]
    >();

    const reliabilityCache = new Map<string, number>();

    for (const record of visibleRecords) {
      const props = record.toPrimitives();

      if (!reliabilityCache.has(props.sourceId)) {
        const source =
          await this.sourceLookup.findById(
            props.sourceId,
          );

        reliabilityCache.set(
          props.sourceId,
          source?.reliability ?? 0,
        );
      }

      const candidate: PopulationCandidate = {
        record,
        reliability:
          reliabilityCache.get(props.sourceId) ?? 0,
      };

      const group =
        groups.get(props.referenceYear) ?? [];

      group.push(candidate);

      groups.set(props.referenceYear, group);
    }

    return [...groups.entries()]
      .sort(([firstYear], [secondYear]) =>
        firstYear - secondYear,
      )
      .map(([referenceYear, candidates]) => {
        const resolution =
          PopulationConflictResolver.resolve(candidates);

        return {
          referenceYear,

          primary: resolution.primary
            ? {
                ...resolution.primary.record.toPrimitives(),
                reliability: resolution.primary.reliability,
              }
            : null,

          alternatives: resolution.alternatives.map(
            (candidate) => ({
              ...candidate.record.toPrimitives(),
              reliability: candidate.reliability,
            }),
          ),

          hasAlternatives: resolution.hasAlternatives,
        };
      });
  }
}