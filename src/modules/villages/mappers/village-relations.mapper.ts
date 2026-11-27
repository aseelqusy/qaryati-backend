import { VillageRelationEntity } from '../entities/village-relation.entity';
import { VillageRelationResponseDto } from '../dto/village-relation.dto';

export class VillageRelationsMapper {
  static toResponse(entity: VillageRelationEntity): VillageRelationResponseDto {
    return {
      id: entity.id,
      villageId: entity.villageId,
      relatedVillageId: entity.relatedVillageId,
      relationType: entity.relationType,
      distanceKm: entity.distanceKm ?? null,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}