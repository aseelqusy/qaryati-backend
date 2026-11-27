import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';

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
}