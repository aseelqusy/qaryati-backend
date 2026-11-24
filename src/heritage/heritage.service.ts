import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageEntity } from '../villages/entities/village.entity';
import { LandmarksRepository } from './landmarks.repository';

@Injectable()
export class HeritageService {
  constructor(
    @InjectRepository(VillageEntity)
    private readonly villages: Repository<VillageEntity>,
    private readonly landmarks: LandmarksRepository,
  ) {}

  async listLandmarks(villageId: string) {
    const villageExists = await this.villages
      .createQueryBuilder('village')
      .where('village.id = :villageId', { villageId })
      .andWhere('village.deleted_at IS NULL')
      .getExists();

    if (!villageExists) {
      throw new NotFoundException('Village not found');
    }

    return this.landmarks.findVerifiedByVillage(villageId);
  }
}