import { EconomicActivityEntity } from '../entities/economic-activity.entity';
import { FacilityEntity } from '../entities/facility.entity';
import {
  EconomicActivityResponseDto,
  FacilityResponseDto,
  PaginatedResponseDto,
} from '../dto/economy-response.dto';

export class EconomyMapper {
  static toActivityResponse(
    entity: EconomicActivityEntity,
  ): EconomicActivityResponseDto {
    return {
      id: entity.id,
      villageId: entity.villageId,
      type: entity.type,
      name: entity.name,
      description: entity.description ?? null,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  static toFacilityResponse(entity: FacilityEntity): FacilityResponseDto {
    return {
      id: entity.id,
      villageId: entity.villageId,
      type: entity.type,
      name: entity.name,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  static toPaginated<TEntity, TDto>(
    result: { items: TEntity[]; total: number; page: number; size: number },
    mapFn: (entity: TEntity) => TDto,
  ): PaginatedResponseDto<TDto> {
    return {
      items: result.items.map(mapFn),
      total: result.total,
      page: result.page,
      size: result.size,
    };
  }
}