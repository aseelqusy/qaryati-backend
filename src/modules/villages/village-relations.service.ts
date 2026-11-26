import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { VillageRelationType } from './entities/village-relation.entity';
import {
  type IVillageRelationsRepository,
  VILLAGE_RELATIONS_REPOSITORY,
} from './repositories/village-relations.repository.interface';
import {
  CreateVillageRelationDto,
  UpdateVillageRelationDto,
  VillageRelationResponseDto,
} from './dto/village-relation.dto';
import { VillageRelationsMapper } from './mappers/village-relations.mapper';

@Injectable()
export class VillageRelationsService {
  constructor(
    @Inject(VILLAGE_RELATIONS_REPOSITORY)
    private readonly relationsRepo: IVillageRelationsRepository,
  ) {}

  async findByVillage(
    villageId: string,
    relationType?: VillageRelationType,
  ): Promise<VillageRelationResponseDto[]> {
    const exists = await this.relationsRepo.villageExists(villageId);
    if (!exists) {
      throw new NotFoundException(`Village with id "${villageId}" not found`);
    }

    const items = await this.relationsRepo.findByVillageId(
      villageId,
      relationType,
    );
    return items.map((item) => VillageRelationsMapper.toResponse(item));
  }

  async create(
    villageId: string,
    dto: CreateVillageRelationDto,
    userId?: string,
  ): Promise<VillageRelationResponseDto> {
    if (villageId === dto.relatedVillageId) {
      throw new BadRequestException('A village cannot be related to itself');
    }

    const [sourceExists, targetExists] = await Promise.all([
      this.relationsRepo.villageExists(villageId),
      this.relationsRepo.villageExists(dto.relatedVillageId),
    ]);

    if (!sourceExists) {
      throw new NotFoundException(`Village with id "${villageId}" not found`);
    }
    if (!targetExists) {
      throw new NotFoundException(
        `Related village with id "${dto.relatedVillageId}" not found`,
      );
    }

    const duplicate = await this.relationsRepo.findDuplicate(
      villageId,
      dto.relatedVillageId,
      dto.relationType,
    );
    if (duplicate) {
      throw new ConflictException(
        'This relation between the two villages already exists',
      );
    }

    const created = await this.relationsRepo.create({
      villageId,
      relatedVillageId: dto.relatedVillageId,
      relationType: dto.relationType,
      distanceKm: dto.distanceKm ?? null,
      createdBy: userId,
    });

    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
    return VillageRelationsMapper.toResponse(created);
  }

  async update(
    villageId: string,
    relationId: string,
    dto: UpdateVillageRelationDto,
  ): Promise<VillageRelationResponseDto> {
    const entity = await this.relationsRepo.findById(relationId);
    if (!entity || entity.villageId !== villageId) {
      throw new NotFoundException(
        `Relation with id "${relationId}" not found for village "${villageId}"`,
      );
    }

    if (dto.relationType && dto.relationType !== entity.relationType) {
      const duplicate = await this.relationsRepo.findDuplicate(
        villageId,
        entity.relatedVillageId,
        dto.relationType,
      );
      if (duplicate && duplicate.id !== relationId) {
        throw new ConflictException(
          'This relation type between the two villages already exists',
        );
      }
      entity.relationType = dto.relationType;
    }

    if (dto.distanceKm !== undefined) {
      entity.distanceKm = dto.distanceKm;
    }

    const saved = await this.relationsRepo.save(entity);
    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
    return VillageRelationsMapper.toResponse(saved);
  }

  async remove(villageId: string, relationId: string): Promise<void> {
    const entity = await this.relationsRepo.findById(relationId);
    if (!entity || entity.villageId !== villageId) {
      throw new NotFoundException(
        `Relation with id "${relationId}" not found for village "${villageId}"`,
      );
    }

    await this.relationsRepo.delete(relationId);
    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
  }
}