import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HeritageItemsRepository } from './heritage-items.repository';
import { LandmarksRepository } from './landmarks.repository';

@Injectable()
export class HeritageService {
  constructor(
    @InjectRepository(VillageEntity)
    private readonly villages: Repository<VillageEntity>,
    private readonly landmarks: LandmarksRepository,
    private readonly heritageItems: HeritageItemsRepository,
  ) {}

  async listLandmarks(villageId: string) {
    await this.requireVillage(villageId);
    return this.landmarks.findVerifiedByVillage(villageId);
  }

  async listHeritageItems(villageId: string) {
    await this.requireVillage(villageId);
    return this.heritageItems.findByVillage(villageId);
  }

  private async requireVillage(villageId: string): Promise<void> {
    const villageExists = await this.villages
      .createQueryBuilder('village')
      .where('village.id = :villageId', { villageId })
      .andWhere('village.deleted_at IS NULL')
      .getExists();

    if (!villageExists) {
      throw new NotFoundException('Village not found');
    }
  }
}