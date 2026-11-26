import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { PopulationRecord } from '../../domain/entities/population-record.entity';

import {
  PopulationRuleError,
} from '../../domain/services/population.rules';

import {
  POPULATION_REPOSITORY,
  type PopulationRepositoryPort,
} from '../../domain/ports/population.repository.port';

import {
  SOURCE_LOOKUP,
  type SourceLookupPort,
} from '../../domain/ports/source-lookup.port';

import {
  PopulationJumpWarningService,
  type PopulationJumpWarning,
} from '../services/population-jump-warning.service';

export interface UpdatePopulationCommand {
  id: string;
  value?: number;
  referenceYear?: number;
  sourceId?: string;
  expectedVersion: number;
  userId: string;
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}

@Injectable()
export class UpdatePopulationUseCase {
  constructor(
    @Inject(POPULATION_REPOSITORY)
    private readonly repository: PopulationRepositoryPort,

    @Inject(SOURCE_LOOKUP)
    private readonly sourceLookup: SourceLookupPort,
  ) {}

  async execute(
    command: UpdatePopulationCommand,
  ): Promise<{
  record: PopulationRecord;
  warnings: PopulationJumpWarning[];
}> {

    const record = await this.repository.findById(
      command.id,
    );

    if (!record) {
      throw new NotFoundException(
        'Population record not found',
      );
    }

    const current = record.toPrimitives();

    if (
      command.role !== 'editor' &&
      command.role !== 'verifier' &&
      command.role !== 'admin'
    ) {
      throw new ForbiddenException(
        'You cannot update population records',
      );
    }

    if (
      command.role === 'editor' &&
      current.createdBy !== command.userId
    ) {
      throw new ForbiddenException(
        'Editors can only update their own records',
      );
    }

    if (
      !Number.isInteger(command.expectedVersion) ||
      command.expectedVersion < 1
    ) {
      throw new BadRequestException(
        'Invalid version',
      );
    }

    if (current.version !== command.expectedVersion) {
      throw new ConflictException(
        'Population record version conflict',
      );
    }

    const value =
      command.value ?? current.value;

    const referenceYear =
      command.referenceYear ?? current.referenceYear;

    const sourceId =
      command.sourceId ?? current.sourceId;

    if (
      value === current.value &&
      referenceYear === current.referenceYear &&
      sourceId === current.sourceId
    ) {
      return {
  record,
  warnings: [],
};
    }

    try {
      record.update(
        value,
        referenceYear,
        sourceId,
      );
    } catch (error) {
      if (error instanceof PopulationRuleError) {
        throw new BadRequestException(
          error.message,
        );
      }

      throw error;
    }

    const source =
      await this.sourceLookup.findById(sourceId);

    if (!source) {
      throw new NotFoundException(
        'Source not found',
      );
    }

    const duplicate = await this.repository.exists(
      current.villageId,
      referenceYear,
      sourceId,
      current.id,
    );

    if (duplicate) {
      throw new ConflictException(
        'Population record already exists for this village, year and source',
      );
    }
const warnings =
  await PopulationJumpWarningService.check(
    this.repository,
    this.sourceLookup,
    current.villageId,
    referenceYear,
    value,
    current.id,
  );
    const updated = await this.repository.update(
      record,
      command.expectedVersion,
    );

    if (!updated) {
      throw new ConflictException(
        'Population record was modified or deleted',
      );
    }

    const saved = await this.repository.findById(
      command.id,
    );

    if (!saved) {
      throw new NotFoundException(
        'Population record not found',
      );
    }

return {
  record: saved,
  warnings,
};  }
}