import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { FacilityEntity } from './entities/facility.entity';
import { CreateFacilityDto } from './dto/create-facility.dto';
import { UpdateFacilityDto } from './dto/update-facility.dto';
import { QueryFacilityDto } from './dto/query-facility.dto';
import {
  FACILITIES_REPOSITORY,
  type FacilitiesRepository,
} from './repositories/facilities.repository.interface';
import type { PaginatedResult } from './economic-activities.service';

@Injectable()
export class FacilitiesService {
  constructor(
    @Inject(FACILITIES_REPOSITORY)
    private readonly repository: FacilitiesRepository,
  ) {}

  async findByVillage(
    villageId: string,
    query: QueryFacilityDto,
  ): Promise<PaginatedResult<FacilityEntity>> {
    await this.ensureVillageExists(villageId);
    const [items, total] = await this.repository.findByVillage(villageId, query);
    return { items, total, page: query.page, size: query.size };
  }

  async create(
    villageId: string,
    dto: CreateFacilityDto,
    userId?: string,
  ): Promise<FacilityEntity> {
    await this.ensureVillageExists(villageId);
    return this.repository.create({ ...dto, villageId, createdBy: userId });
  }

  async update(id: string, dto: UpdateFacilityDto): Promise<FacilityEntity> {
    await this.ensureFacilityExists(id);
    const updated = await this.repository.update(id, dto);
    if (!updated) throw new NotFoundException('Facility not found');
    return updated;
  }

  async remove(id: string): Promise<void> {
    await this.ensureFacilityExists(id);
    await this.repository.softDelete(id);
  }

  private async ensureVillageExists(villageId: string): Promise<void> {
    if (!(await this.repository.villageExists(villageId))) {
      throw new NotFoundException('Village not found');
    }
  }

  private async ensureFacilityExists(id: string): Promise<void> {
    if (!(await this.repository.findById(id))) {
      throw new NotFoundException('Facility not found');
    }
  }
}