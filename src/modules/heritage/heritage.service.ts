import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';

import type { CurrentUserPayload } from '../common/decorators/current-user.decorator';
import type { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HeritageItemResponseDto } from './dto/heritage-item-response.dto';
import { LandmarkResponseDto } from './dto/landmark-response.dto';
import { HERITAGE_ITEMS_REPOSITORY } from './repositories/heritage-items.repository';
import type { HeritageItemsRepository } from './repositories/heritage-items.repository';
import { LANDMARKS_REPOSITORY } from './repositories/landmarks.repository';
import type { LandmarksRepository } from './repositories/landmarks.repository';

@Injectable()
export class HeritageService {
  constructor(
    @Inject(LANDMARKS_REPOSITORY)
    private readonly landmarks: LandmarksRepository,
    @Inject(HERITAGE_ITEMS_REPOSITORY)
    private readonly heritageItems: HeritageItemsRepository,
    private readonly dataSource: DataSource,
  ) {}

  async listLandmarks(
    villageId: string,
    pagination: PaginationQueryDto,
    actor?: CurrentUserPayload,
  ): Promise<LandmarkResponseDto[]> {
    await this.requireVillage(villageId);

    const landmarks = await this.landmarks.findByVillage(villageId, {
      includeUnverified: actor !== undefined && actor.role !== 'viewer',
      limit: pagination.size,
      offset: pagination.offset,
    });

    return landmarks.map((landmark) => LandmarkResponseDto.fromRecord(landmark));
  }

  async listHeritageItems(
    villageId: string,
    pagination: PaginationQueryDto,
  ): Promise<HeritageItemResponseDto[]> {
    await this.requireVillage(villageId);

    const items = await this.heritageItems.findByVillage(villageId, {
      limit: pagination.size,
      offset: pagination.offset,
    });

    return items.map((item) => HeritageItemResponseDto.fromRecord(item));
  }

  private async requireVillage(villageId: string): Promise<void> {
    const villageExists = await this.dataSource
      .getRepository(VillageEntity)
      .exists({ where: { id: villageId, deletedAt: IsNull() } });

    if (!villageExists) {
      throw new NotFoundException('Village not found');
    }
  }
}