import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { EconomicActivityEntity } from '../entities/economic-activity.entity';
import { FacilityEntity } from '../entities/facility.entity';

import {
  EconomicActivityResponseDto,
  EconomyLinksDto,
  FacilityResponseDto,
  PaginatedResponseDto,
} from '../dto/economy-response.dto';

@Injectable()
export class EconomyMapper {
  constructor(private readonly configService: ConfigService) {}

  private getBaseUrl(): string {
    return this.configService
      .getOrThrow<string>('API_BASE_URL')
      .replace(/\/+$/, '');
  }

  toActivityResponse(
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
      links: this.toLinks(
      entity.villageId,
      'economic-activities',
      entity.id,
    ),
    };
  }

  toFacilityResponse(
    entity: FacilityEntity,
  ): FacilityResponseDto {
    return {
      id: entity.id,
      villageId: entity.villageId,
      type: entity.type,
      name: entity.name,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      links: this.toLinks(
      entity.villageId,
      'facilities',
      entity.id,
    ),
    };
  }

      private toLinks(
      villageId: string,
      resource: 'economic-activities' | 'facilities',
      resourceId: string,
    ): EconomyLinksDto {
      return {
        self: `${this.getBaseUrl()}/api/v1/villages/${villageId}/${resource}/${resourceId}`,
      };
    }

  toPaginated<TEntity, TDto>(
    result: {
      items: TEntity[];
      total: number;
      page: number;
      size: number;
    },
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