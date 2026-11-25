import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HistoricalEventsRepository } from './historical-events.repository';

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(VillageEntity)
    private readonly villages: Repository<VillageEntity>,
    private readonly historicalEvents: HistoricalEventsRepository,
  ) {}

  async getOverview(villageId: string) {
    const village = await this.requireVillage(villageId);

    return {
      villageId: village.id,
      historyOverview: village.historyOverview ?? null,
    };
  }

  async listHistoricalEvents(villageId: string) {
    await this.requireVillage(villageId);
    return this.historicalEvents.findVerifiedByVillage(villageId);
  }

  private async requireVillage(villageId: string): Promise<VillageEntity> {
    const village = await this.villages
      .createQueryBuilder('village')
      .select(['village.id', 'village.historyOverview'])
      .where('village.id = :villageId', { villageId })
      .andWhere('village.deleted_at IS NULL')
      .getOne();

    if (!village) {
      throw new NotFoundException('Village not found');
    }

    return village;
  }
}