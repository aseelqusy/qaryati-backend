import { GovernorateEntity } from '../entities/governorate.entity';
import { MunicipalityEntity } from '../entities/municipality.entity';
import { GovernorateResponseDto } from '../dto/governorate.dto';
import { MunicipalityResponseDto } from '../dto/municipality.dto';

export class LookupsMapper {
  static toGovernorateResponse(
    entity: GovernorateEntity,
  ): GovernorateResponseDto {
    return {
      id: entity.id,
      nameAr: entity.nameAr,
      nameEn: entity.nameEn,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  static toMunicipalityResponse(
    entity: MunicipalityEntity,
  ): MunicipalityResponseDto {
    return {
      id: entity.id,
      governorateId: entity.governorateId,
      nameAr: entity.nameAr,
      nameEn: entity.nameEn,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}