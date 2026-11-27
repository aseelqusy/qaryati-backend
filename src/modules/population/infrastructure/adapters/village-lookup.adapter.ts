import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';

import { VillageEntity } from '../../../villages/entities/village.entity';

import type { VillageLookupPort } from '../../domain/ports/village-lookup.port';

@Injectable()
export class VillageLookupAdapter
  implements VillageLookupPort
{
  constructor(
    @InjectRepository(VillageEntity)
    private readonly repository: Repository<VillageEntity>,
  ) {}

  async exists(villageId: string): Promise<boolean> {
    return this.repository.exists({
      where: {
        id: villageId,
        deletedAt: IsNull(),
      },
    });
  }
}