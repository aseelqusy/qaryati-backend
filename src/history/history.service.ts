import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageEntity } from '../villages/entities/village.entity';

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(VillageEntity)
    private readonly villages: Repository<VillageEntity>,
  ) {}

  async getOverview(villageId: string) {
    const village = await this.villages
      .createQueryBuilder('village')
      .select(['village.id', 'village.historyOverview'])
      .where('village.id = :villageId', { villageId })
      .andWhere('village.deleted_at IS NULL')
      .getOne();

    if (!village) {
      throw new NotFoundException('Village not found');
    }

    return {
      villageId: village.id,
      historyOverview: village.historyOverview ?? null,
    };
  }
}