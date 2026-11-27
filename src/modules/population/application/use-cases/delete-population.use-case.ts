import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import {
  POPULATION_REPOSITORY,
  type PopulationRepositoryPort,
} from '../../domain/ports/population.repository.port';

export interface DeletePopulationCommand {
  id: string;
  expectedVersion: number;
  userId: string;
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}

@Injectable()
export class DeletePopulationUseCase {
  constructor(
    @Inject(POPULATION_REPOSITORY)
    private readonly repository: PopulationRepositoryPort,
  ) {}

  async execute(
    command: DeletePopulationCommand,
  ): Promise<void> {
    if (command.role !== 'admin') {
      throw new ForbiddenException(
        'Only admins can delete population records',
      );
    }

    if (
      !Number.isInteger(command.expectedVersion) ||
      command.expectedVersion < 1
    ) {
      throw new BadRequestException('Invalid version');
    }

    const record = await this.repository.findById(
      command.id,
    );

    if (!record) {
      throw new NotFoundException(
        'Population record not found',
      );
    }

    if (
      record.toPrimitives().version !==
      command.expectedVersion
    ) {
      throw new ConflictException(
        'Population record version conflict',
      );
    }

    const deleted = await this.repository.softDelete(
      command.id,
      command.expectedVersion,
    );

    if (!deleted) {
      throw new ConflictException(
        'Population record was modified or deleted',
      );
    }
  }
}