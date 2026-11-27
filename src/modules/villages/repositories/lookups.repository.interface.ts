import { GovernorateEntity } from '../entities/governorate.entity';
import { MunicipalityEntity } from '../entities/municipality.entity';

export const LOOKUPS_REPOSITORY = Symbol('LOOKUPS_REPOSITORY');

export interface ILookupsRepository {
  // Governorates
  findAllGovernorates(): Promise<GovernorateEntity[]>;
  findGovernorateById(id: string): Promise<GovernorateEntity | null>;
  findGovernorateByNames(
    nameAr: string,
    nameEn: string,
  ): Promise<GovernorateEntity | null>;
  createGovernorate(
    data: Partial<GovernorateEntity>,
  ): Promise<GovernorateEntity>;
  saveGovernorate(entity: GovernorateEntity): Promise<GovernorateEntity>;

  // Municipalities
  findMunicipalities(governorateId?: string): Promise<MunicipalityEntity[]>;
  findMunicipalityById(id: string): Promise<MunicipalityEntity | null>;
  createMunicipality(
    data: Partial<MunicipalityEntity>,
  ): Promise<MunicipalityEntity>;
  saveMunicipality(entity: MunicipalityEntity): Promise<MunicipalityEntity>;
}