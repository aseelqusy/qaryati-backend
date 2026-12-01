import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { CreateSourceDto } from './dto/create-source.dto';
import { UpdateSourceDto } from './dto/update-source.dto';
import { SourceResponseDto } from './dto/source-response.dto';

import {
  SOURCES_REPOSITORY,
} from './repositories/sources.repository.interface';

import type {
  SourcesRepository,
} from './repositories/sources.repository.interface';



@Injectable()
export class SourcesService {
  constructor(
    @Inject(SOURCES_REPOSITORY)
    private readonly sourcesRepository: SourcesRepository,
  ) {}

  async create(
    dto: CreateSourceDto,
    userId?: string,
  ): Promise<SourceResponseDto> {
    const source = await this.sourcesRepository.create({
      ...dto,
      createdBy: userId,
    });

    return SourceResponseDto.fromEntity(source);
  }

  async findAll(page: number = 1, size: number = 20) {
    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(size) ||
      page < 1 ||
      size < 1 ||
      size > 100 ||
      !Number.isSafeInteger((page - 1) * size)
    ) {
      throw new BadRequestException(
        'Invalid pagination parameters',
      );
    }

    const [sources, total] =
      await this.sourcesRepository.findAll(page, size);

    return {
      data: sources.map((source) =>
        SourceResponseDto.fromEntity(source),
      ),
      meta: {
        page,
        size,
        total,
        totalPages: Math.ceil(total / size),
      },
    };
  }

  async findById(id: string): Promise<SourceResponseDto> {
    const source =
      await this.sourcesRepository.findById(id);

    if (!source) {
      throw new NotFoundException('Source not found');
    }

    return SourceResponseDto.fromEntity(source);
  }


  async update(
    id: string,
    dto: UpdateSourceDto,
    userId: string,
    role: 'viewer' | 'editor' | 'verifier' | 'admin',
  ): Promise<SourceResponseDto> {

    if (
      role !== 'editor' &&
      role !== 'verifier' &&
      role !== 'admin'
    ) {
      throw new ForbiddenException(
        'You cannot update sources',
      );
    }

    if (
      !Object.values(dto).some(
        (value) => value !== undefined,
      )
    ) {
      throw new BadRequestException(
        'No fields provided for update',
      );
    }

    const source =
      await this.sourcesRepository.findById(id);

    if (!source) {
      throw new NotFoundException('Source not found');
    }

    if (
      role === 'editor' &&
      source.createdBy !== userId
    ) {
      throw new ForbiddenException(
        'Editors can only update their own sources',
      );
    }

    const updated =
      await this.sourcesRepository.update(id, dto);

    if (!updated) {
      throw new NotFoundException('Source not found');
    }

    return this.findById(id);
  }

}