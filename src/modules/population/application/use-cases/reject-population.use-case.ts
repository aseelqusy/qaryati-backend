import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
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

export interface RejectPopulationCommand {
  id: string;
  expectedVersion: number;
  userId: string;
  reason: string;
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}

@Injectable()
export class RejectPopulationUseCase {
  constructor(
    @Inject(POPULATION_REPOSITORY)
    private readonly repository: PopulationRepositoryPort,
  ) {}

  async execute(
    command: RejectPopulationCommand,
  ): Promise<PopulationRecord> {
    if (
      command.role !== 'verifier' &&
      command.role !== 'admin'
    ) {
      throw new ForbiddenException(
        'You cannot reject population records',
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

    try {
      PopulationRules.validateRejectionReason(
        command.reason,
      );
    } catch (error) {
      if (error instanceof PopulationRuleError) {
        throw new BadRequestException(error.message);
      }

      throw error;
    }

    const record = await this.repository.findById(
      command.id,
    );

    if (!record) {
      throw new NotFoundException(
        'Population record not found',
      );
    }

    const current = record.toPrimitives();

    if (current.version !== command.expectedVersion) {
      throw new ConflictException(
        'Population record version conflict',
      );
    }

    try {
      record.reject(
        command.userId,
        command.reason,
      );
    } catch (error) {
      if (error instanceof PopulationRuleError) {
        throw new ConflictException(error.message);
      }

      throw error;
    }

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

    return saved;
  }
}