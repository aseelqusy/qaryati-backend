import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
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
    const [items, total] = await this.repository.findByVillage(
      villageId,
      query,
    );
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

  async update(
    id: string,
    dto: UpdateFacilityDto,
    userId: string,
    role: CurrentUserPayload['role'],
  ): Promise<FacilityEntity> {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException('No fields provided for update');
    }

    const facility = await this.ensureFacilityExists(id);

    if (role === 'editor' && facility.createdBy !== userId) {
      throw new ForbiddenException('Editors can only update their own records');
    }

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

  private async ensureFacilityExists(id: string): Promise<FacilityEntity> {
    const facility = await this.repository.findById(id);
    if (!facility) {
      throw new NotFoundException('Facility not found');
    }
    return facility;
  }
}
