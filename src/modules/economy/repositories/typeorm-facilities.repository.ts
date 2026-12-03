import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FacilityEntity } from '../entities/facility.entity';
import { VillageEntity } from '../../villages/entities/village.entity';
import { QueryFacilityDto } from '../dto/query-facility.dto';
import { FacilitiesRepository } from './facilities.repository.interface';

@Injectable()
export class TypeOrmFacilitiesRepository implements FacilitiesRepository {
  constructor(
    @InjectRepository(FacilityEntity)
    private readonly repo: Repository<FacilityEntity>,
    @InjectRepository(VillageEntity)
    private readonly villagesRepo: Repository<VillageEntity>,
  ) {}

  findByVillage(villageId: string, query: QueryFacilityDto) {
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

  create(data: Partial<FacilityEntity>) {
    return this.repo.save(this.repo.create(data));
  }

  async update(id: string, data: Partial<FacilityEntity>) {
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
