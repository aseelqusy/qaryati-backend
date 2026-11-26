import { randomUUID } from 'node:crypto';

import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { PopulationRecord } from '../../domain/entities/population-record.entity';

import {
  PopulationRules,
  PopulationRuleError,
} from '../../domain/services/population.rules';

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

export interface CreatePopulationCommand {
  villageId: string;
  value: number;
  referenceYear: number;
  sourceId: string;
  createdBy: string;
}

@Injectable()
export class CreatePopulationUseCase {
  constructor(
    @Inject(POPULATION_REPOSITORY)
    private readonly repository: PopulationRepositoryPort,

    @Inject(VILLAGE_LOOKUP)
    private readonly villageLookup: VillageLookupPort,

    @Inject(SOURCE_LOOKUP)
    private readonly sourceLookup: SourceLookupPort,
  ) {}

  async execute(
    command: CreatePopulationCommand,
  ): Promise<PopulationRecord> {
    try {
      PopulationRules.validateValue(command.value);

      PopulationRules.validateYear(
        command.referenceYear,
      );

      PopulationRules.validateSource(
        command.sourceId,
      );
    } catch (error) {
      if (error instanceof PopulationRuleError) {
        throw new BadRequestException(error.message);
      }

      throw error;
    }

    const villageExists =
      await this.villageLookup.exists(
        command.villageId,
      );

    if (!villageExists) {
      throw new NotFoundException(
        'Village not found',
      );
    }

    const source =
      await this.sourceLookup.findById(
        command.sourceId,
      );

    if (!source) {
      throw new NotFoundException(
        'Source not found',
      );
    }

    const duplicate = await this.repository.exists(
      command.villageId,
      command.referenceYear,
      command.sourceId,
    );

    if (duplicate) {
      throw new ConflictException(
        'Population record already exists for this village, year and source',
      );
    }

    const record = PopulationRecord.create(
      randomUUID(),
      command.villageId,
      command.value,
      command.referenceYear,
      command.sourceId,
      command.createdBy,
    );

    return this.repository.create(record);
  }
}