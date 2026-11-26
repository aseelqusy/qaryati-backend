import { VillageNameEntity } from '../entities/village-name.entity';
import { VillageNameResponseDto } from '../dto/village-name.dto';

export class VillageNamesMapper {
  static toResponse(entity: VillageNameEntity): VillageNameResponseDto {
    return {
      id: entity.id,
      villageId: entity.villageId,
      name: entity.name,
      nameType: entity.nameType,
      language: entity.language ?? null,
      notes: entity.notes ?? null,
      sourceId: entity.sourceId ?? null,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}