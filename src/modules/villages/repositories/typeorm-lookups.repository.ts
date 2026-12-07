import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager } from 'typeorm';
import { Repository } from 'typeorm';
import { GovernorateEntity } from '../entities/governorate.entity';
import { MunicipalityEntity } from '../entities/municipality.entity';
import { ILookupsRepository } from './lookups.repository.interface';

@Injectable()
export class TypeOrmLookupsRepository implements ILookupsRepository {
  constructor(
    @InjectRepository(GovernorateEntity)
    private readonly governorateRepo: Repository<GovernorateEntity>,
    @InjectRepository(MunicipalityEntity)
    private readonly municipalityRepo: Repository<MunicipalityEntity>,
  ) {}

  findAllGovernorates(): Promise<GovernorateEntity[]> {
    return this.governorateRepo.find({
      order: { nameEn: 'ASC' },
    });
  }

  findGovernorateById(id: string): Promise<GovernorateEntity | null> {
    return this.governorateRepo.findOne({ where: { id } });
  }

  findGovernorateByNames(
    nameAr: string,
    nameEn: string,
  ): Promise<GovernorateEntity | null> {
    return this.governorateRepo.findOne({
      where: [{ nameAr }, { nameEn }],
    });
  }

  createGovernorate(
    data: Partial<GovernorateEntity>,
    manager?: EntityManager,
  ): Promise<GovernorateEntity> {
    const repo = manager
      ? manager.getRepository(GovernorateEntity)
      : this.governorateRepo;
    const entity = repo.create(data);
    return repo.save(entity);
  }

  saveGovernorate(
    entity: GovernorateEntity,
    manager?: EntityManager,
  ): Promise<GovernorateEntity> {
    const repo = manager
      ? manager.getRepository(GovernorateEntity)
      : this.governorateRepo;
    return repo.save(entity);
  }

  findMunicipalities(governorateId?: string): Promise<MunicipalityEntity[]> {
    return this.municipalityRepo.find({
      where: governorateId ? { governorateId } : {},
      order: { nameEn: 'ASC' },
    });
  }

  findMunicipalityById(id: string): Promise<MunicipalityEntity | null> {
    return this.municipalityRepo.findOne({ where: { id } });
  }

  createMunicipality(
    data: Partial<MunicipalityEntity>,
    manager?: EntityManager,
  ): Promise<MunicipalityEntity> {
    const repo = manager
      ? manager.getRepository(MunicipalityEntity)
      : this.municipalityRepo;
    const entity = repo.create(data);
    return repo.save(entity);
  }

  saveMunicipality(
    entity: MunicipalityEntity,
    manager?: EntityManager,
  ): Promise<MunicipalityEntity> {
    const repo = manager
      ? manager.getRepository(MunicipalityEntity)
      : this.municipalityRepo;
    return repo.save(entity);
  }
}