import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import {
  type ILookupsRepository,
  LOOKUPS_REPOSITORY,
} from './repositories/lookups.repository.interface';
import {
  CreateGovernorateDto,
  GovernorateResponseDto,
  UpdateGovernorateDto,
} from './dto/governorate.dto';
import {
  CreateMunicipalityDto,
  MunicipalityResponseDto,
  UpdateMunicipalityDto,
} from './dto/municipality.dto';
import { LookupsMapper } from './mappers/lookups.mapper';

@Injectable()
export class LookupsService {
  constructor(
    @Inject(LOOKUPS_REPOSITORY)
    private readonly lookupsRepo: ILookupsRepository,
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  // --- Governorates ---

  async findAllGovernorates(): Promise<GovernorateResponseDto[]> {
    const items = await this.lookupsRepo.findAllGovernorates();
    return items.map((item) => LookupsMapper.toGovernorateResponse(item));
  }

  async findGovernorateById(id: string): Promise<GovernorateResponseDto> {
    const entity = await this.lookupsRepo.findGovernorateById(id);
    if (!entity) {
      throw new NotFoundException(`Governorate with id "${id}" not found`);
    }
    return LookupsMapper.toGovernorateResponse(entity);
  }

  async createGovernorate(
    dto: CreateGovernorateDto,
    actor: CurrentUserPayload,
  ): Promise<GovernorateResponseDto> {
    const nameAr = dto.nameAr.trim();
    const nameEn = dto.nameEn.trim();

    const existing = await this.lookupsRepo.findGovernorateByNames(
      nameAr,
      nameEn,
    );
    if (existing) {
      throw new ConflictException(
        'A governorate with the same Arabic or English name already exists',
      );
    }

    const created = await this.dataSource.transaction(async (manager) => {
      const entity = await this.lookupsRepo.createGovernorate(
        {
          nameAr,
          nameEn,
          createdBy: actor.sub,
        },
        manager,
      );

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'create',
          entity: 'governorates',
          entityId: entity.id,
          before: null,
          after: { nameAr: entity.nameAr, nameEn: entity.nameEn },
          requestId: randomUUID(),
        },
        manager,
      );

      return entity;
    });

    return LookupsMapper.toGovernorateResponse(created);
  }

  async updateGovernorate(
    id: string,
    dto: UpdateGovernorateDto,
    actor: CurrentUserPayload,
  ): Promise<GovernorateResponseDto> {
    const entity = await this.lookupsRepo.findGovernorateById(id);
    if (!entity) {
      throw new NotFoundException(`Governorate with id "${id}" not found`);
    }

    const before = {
      nameAr: entity.nameAr,
      nameEn: entity.nameEn,
    };

    if (dto.nameAr !== undefined || dto.nameEn !== undefined) {
      const nextAr = dto.nameAr?.trim() ?? entity.nameAr;
      const nextEn = dto.nameEn?.trim() ?? entity.nameEn;
      const duplicate = await this.lookupsRepo.findGovernorateByNames(
        nextAr,
        nextEn,
      );
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(
          'Another governorate with that Arabic or English name already exists',
        );
      }
      entity.nameAr = nextAr;
      entity.nameEn = nextEn;
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const updated = await this.lookupsRepo.saveGovernorate(entity, manager);

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'update',
          entity: 'governorates',
          entityId: updated.id,
          before,
          after: { nameAr: updated.nameAr, nameEn: updated.nameEn },
          requestId: randomUUID(),
        },
        manager,
      );

      return updated;
    });

    return LookupsMapper.toGovernorateResponse(saved);
  }

  // --- Municipalities ---

  async findMunicipalities(
    governorateId?: string,
  ): Promise<MunicipalityResponseDto[]> {
    const items = await this.lookupsRepo.findMunicipalities(governorateId);
    return items.map((item) => LookupsMapper.toMunicipalityResponse(item));
  }

  async findMunicipalityById(id: string): Promise<MunicipalityResponseDto> {
    const entity = await this.lookupsRepo.findMunicipalityById(id);
    if (!entity) {
      throw new NotFoundException(`Municipality with id "${id}" not found`);
    }
    return LookupsMapper.toMunicipalityResponse(entity);
  }

  async createMunicipality(
    dto: CreateMunicipalityDto,
    actor: CurrentUserPayload,
  ): Promise<MunicipalityResponseDto> {
    const governorate = await this.lookupsRepo.findGovernorateById(
      dto.governorateId,
    );
    if (!governorate) {
      throw new NotFoundException(
        `Governorate with id "${dto.governorateId}" not found`,
      );
    }

    const created = await this.dataSource.transaction(async (manager) => {
      const entity = await this.lookupsRepo.createMunicipality(
        {
          governorateId: dto.governorateId,
          nameAr: dto.nameAr.trim(),
          nameEn: dto.nameEn.trim(),
          createdBy: actor.sub,
        },
        manager,
      );

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'create',
          entity: 'municipalities',
          entityId: entity.id,
          before: null,
          after: {
            governorateId: entity.governorateId,
            nameAr: entity.nameAr,
            nameEn: entity.nameEn,
          },
          requestId: randomUUID(),
        },
        manager,
      );

      return entity;
    });

    return LookupsMapper.toMunicipalityResponse(created);
  }

  async updateMunicipality(
    id: string,
    dto: UpdateMunicipalityDto,
    actor: CurrentUserPayload,
  ): Promise<MunicipalityResponseDto> {
    const entity = await this.lookupsRepo.findMunicipalityById(id);
    if (!entity) {
      throw new NotFoundException(`Municipality with id "${id}" not found`);
    }

    const before = {
      governorateId: entity.governorateId,
      nameAr: entity.nameAr,
      nameEn: entity.nameEn,
    };

    if (dto.governorateId && dto.governorateId !== entity.governorateId) {
      const governorate = await this.lookupsRepo.findGovernorateById(
        dto.governorateId,
      );
      if (!governorate) {
        throw new NotFoundException(
          `Governorate with id "${dto.governorateId}" not found`,
        );
      }
      entity.governorateId = dto.governorateId;
    }

    if (dto.nameAr !== undefined) entity.nameAr = dto.nameAr.trim();
    if (dto.nameEn !== undefined) entity.nameEn = dto.nameEn.trim();

    const saved = await this.dataSource.transaction(async (manager) => {
      const updated = await this.lookupsRepo.saveMunicipality(entity, manager);

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'update',
          entity: 'municipalities',
          entityId: updated.id,
          before,
          after: {
            governorateId: updated.governorateId,
            nameAr: updated.nameAr,
            nameEn: updated.nameEn,
          },
          requestId: randomUUID(),
        },
        manager,
      );

      return updated;
    });

    return LookupsMapper.toMunicipalityResponse(saved);
  }
}