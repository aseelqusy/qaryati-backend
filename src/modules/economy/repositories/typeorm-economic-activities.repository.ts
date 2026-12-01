import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EconomicActivityEntity } from '../entities/economic-activity.entity';
import { VillageEntity } from '../../villages/entities/village.entity';
import { QueryEconomicActivityDto } from '../dto/query-economic-activity.dto';
import { EconomicActivitiesRepository } from './economic-activities.repository.interface';

@Injectable()
export class TypeOrmEconomicActivitiesRepository
  implements EconomicActivitiesRepository
{
  constructor(
    @InjectRepository(EconomicActivityEntity)
    private readonly repo: Repository<EconomicActivityEntity>,
    @InjectRepository(VillageEntity)
    private readonly villagesRepo: Repository<VillageEntity>,
  ) {}

  findByVillage(villageId: string, query: QueryEconomicActivityDto) {
    return this.repo.findAndCount({
      where: { villageId, ...(query.type ? { type: query.type } : {}) },
      order: { createdAt: 'DESC' },
      skip: (query.page - 1) * query.size,
      take: query.size,
    });
  }

  findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }

  create(data: Partial<EconomicActivityEntity>) {
    return this.repo.save(this.repo.create(data));
  }

  async update(id: string, data: Partial<EconomicActivityEntity>) {
    await this.repo.update(id, data);
    return this.findById(id);
  }

  async softDelete(id: string) {
    const result = await this.repo.softDelete(id);
    return (result.affected ?? 0) > 0;
  }

  async villageExists(villageId: string) {
    return this.villagesRepo.exists({ where: { id: villageId } });
  }
}