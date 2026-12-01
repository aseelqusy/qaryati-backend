import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EconomicActivityEntity } from './entities/economic-activity.entity';
import { CreateEconomicActivityDto } from './dto/create-economic-activity.dto';
import { UpdateEconomicActivityDto } from './dto/update-economic-activity.dto';
import { QueryEconomicActivityDto } from './dto/query-economic-activity.dto';
import {
  ECONOMIC_ACTIVITIES_REPOSITORY,
  type EconomicActivitiesRepository,
} from './repositories/economic-activities.repository.interface';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

@Injectable()
export class EconomicActivitiesService {
  constructor(
    @Inject(ECONOMIC_ACTIVITIES_REPOSITORY)
    private readonly repository: EconomicActivitiesRepository,
  ) {}

  async findByVillage(
    villageId: string,
    query: QueryEconomicActivityDto,
  ): Promise<PaginatedResult<EconomicActivityEntity>> {
    await this.ensureVillageExists(villageId);
    const [items, total] = await this.repository.findByVillage(villageId, query);
    return { items, total, page: query.page, size: query.size };
  }

  async create(
    villageId: string,
    dto: CreateEconomicActivityDto,
    userId?: string,
  ): Promise<EconomicActivityEntity> {
    await this.ensureVillageExists(villageId);
    return this.repository.create({ ...dto, villageId, createdBy: userId });
  }

  async update(
    id: string,
    dto: UpdateEconomicActivityDto,
  ): Promise<EconomicActivityEntity> {
    await this.ensureActivityExists(id);
    const updated = await this.repository.update(id, dto);
    if (!updated) throw new NotFoundException('Economic activity not found');
    return updated;
  }

  async remove(id: string): Promise<void> {
    await this.ensureActivityExists(id);
    await this.repository.softDelete(id);
  }

  private async ensureVillageExists(villageId: string): Promise<void> {
    if (!(await this.repository.villageExists(villageId))) {
      throw new NotFoundException('Village not found');
    }
  }

  private async ensureActivityExists(id: string): Promise<void> {
    if (!(await this.repository.findById(id))) {
      throw new NotFoundException('Economic activity not found');
    }
  }
}