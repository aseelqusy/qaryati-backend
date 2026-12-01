import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In } from 'typeorm';

import { SourceEntity } from '../../../sources/entities/source.entity';

import type {
  SourceLookupPort,
  SourceInfo,
} from '../../domain/ports/source-lookup.port';

@Injectable()
export class SourceLookupAdapter
  implements SourceLookupPort
{
  constructor(
    @InjectRepository(SourceEntity)
    private readonly repository: Repository<SourceEntity>,
  ) {}

  async findById(sourceId: string): Promise<SourceInfo | null> {
    const source = await this.repository.findOne({
      where: {
        id: sourceId,
        deletedAt: IsNull(),
      },
      select: {
        id: true,
        reliability: true,
      },
    });

    if (!source) {
      return null;
    }

    return {
      id: source.id,
      reliability: source.reliability,
    };
  }

  async findByIds(sourceIds: string[]): Promise<SourceInfo[]> {
    if (sourceIds.length === 0) {
      return [];
    }

    const sources = await this.repository.find({
      where: {
        id: In(sourceIds),
        deletedAt: IsNull(),
      },
      select: {
        id: true,
        reliability: true,
      },
    });

    return sources.map((source) => ({
      id: source.id,
      reliability: source.reliability,
    }));
  }
}