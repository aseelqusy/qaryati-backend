import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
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
  ): Promise<GovernorateEntity> {
    const entity = this.governorateRepo.create(data);
    return this.governorateRepo.save(entity);
  }

  saveGovernorate(entity: GovernorateEntity): Promise<GovernorateEntity> {
    return this.governorateRepo.save(entity);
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
  ): Promise<MunicipalityEntity> {
    const entity = this.municipalityRepo.create(data);
    return this.municipalityRepo.save(entity);
  }

  saveMunicipality(entity: MunicipalityEntity): Promise<MunicipalityEntity> {
    return this.municipalityRepo.save(entity);
  }
}