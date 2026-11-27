import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
    userId?: string,
  ): Promise<GovernorateResponseDto> {
    const existing = await this.lookupsRepo.findGovernorateByNames(
      dto.nameAr,
      dto.nameEn,
    );
    if (existing) {
      throw new ConflictException(
        'A governorate with the same Arabic or English name already exists',
      );
    }

    const created = await this.lookupsRepo.createGovernorate({
      nameAr: dto.nameAr.trim(),
      nameEn: dto.nameEn.trim(),
      createdBy: userId,
    });

    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
    return LookupsMapper.toGovernorateResponse(created);
  }

  async updateGovernorate(
    id: string,
    dto: UpdateGovernorateDto,
  ): Promise<GovernorateResponseDto> {
    const entity = await this.lookupsRepo.findGovernorateById(id);
    if (!entity) {
      throw new NotFoundException(`Governorate with id "${id}" not found`);
    }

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

    const saved = await this.lookupsRepo.saveGovernorate(entity);
    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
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
    userId?: string,
  ): Promise<MunicipalityResponseDto> {
    const governorate = await this.lookupsRepo.findGovernorateById(
      dto.governorateId,
    );
    if (!governorate) {
      throw new NotFoundException(
        `Governorate with id "${dto.governorateId}" not found`,
      );
    }

    const created = await this.lookupsRepo.createMunicipality({
      governorateId: dto.governorateId,
      nameAr: dto.nameAr.trim(),
      nameEn: dto.nameEn.trim(),
      createdBy: userId,
    });

    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
    return LookupsMapper.toMunicipalityResponse(created);
  }

  async updateMunicipality(
    id: string,
    dto: UpdateMunicipalityDto,
  ): Promise<MunicipalityResponseDto> {
    const entity = await this.lookupsRepo.findMunicipalityById(id);
    if (!entity) {
      throw new NotFoundException(`Municipality with id "${id}" not found`);
    }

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

    const saved = await this.lookupsRepo.saveMunicipality(entity);
    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
    return LookupsMapper.toMunicipalityResponse(saved);
  }
}