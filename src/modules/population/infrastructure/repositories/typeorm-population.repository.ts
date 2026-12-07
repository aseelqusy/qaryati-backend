import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Not, In } from 'typeorm';

import { PopulationRecord } from '../../domain/entities/population-record.entity';

import type { PopulationRepositoryPort } from '../../domain/ports/population.repository.port';

import { PopulationRecordOrmEntity } from '../entities/population-record.orm-entity';

import { PopulationMapper } from '../mappers/population.mapper';

@Injectable()
export class TypeOrmPopulationRepository
  implements PopulationRepositoryPort
{
  constructor(
    @InjectRepository(PopulationRecordOrmEntity)
    private readonly repository: Repository<PopulationRecordOrmEntity>,
  ) {}

  async create(
    record: PopulationRecord,
  ): Promise<PopulationRecord> {
    const entity = PopulationMapper.toPersistence(record);

    await this.repository.insert(entity);

    const saved = await this.repository.findOneByOrFail({
      id: entity.id,
    });

    return PopulationMapper.toDomain(saved);
  }

  async findById(
    id: string,
  ): Promise<PopulationRecord | null> {
    const entity = await this.repository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
    });

    return entity
      ? PopulationMapper.toDomain(entity)
      : null;
  }

  async findByVillage(
    villageId: string,
  ): Promise<PopulationRecord[]> {
    const entities = await this.repository.find({
      where: {
        villageId,
        deletedAt: IsNull(),
      },
      order: {
        referenceYear: 'ASC',
        updatedAt: 'DESC',
      },
    });

    return entities.map((entity) =>
      PopulationMapper.toDomain(entity),
    );
  }

  async findByVillageAndYear(
    villageId: string,
    referenceYear: number,
  ): Promise<PopulationRecord[]> {
    const entities = await this.repository.find({
      where: {
        villageId,
        referenceYear,
        deletedAt: IsNull(),
      },
      order: {
        updatedAt: 'DESC',
      },
    });

    return entities.map((entity) =>
      PopulationMapper.toDomain(entity),
    );
  }

  async findByVillageAndYears(
    villageId: string,
    referenceYears: number[],
  ): Promise<PopulationRecord[]> {
    const entities = await this.repository.find({
      where: {
        villageId,
        referenceYear: In(referenceYears),
        deletedAt: IsNull(),
      },
      order: {
        referenceYear: 'ASC',
        updatedAt: 'DESC',
      },
    });

    return entities.map((entity) =>
      PopulationMapper.toDomain(entity),
    );
  }

  async exists(
    villageId: string,
    referenceYear: number,
    sourceId: string,
    excludeId?: string,
  ): Promise<boolean> {
    return this.repository.exists({
      where: {
        villageId,
        referenceYear,
        sourceId,
        deletedAt: IsNull(),
        ...(excludeId ? { id: Not(excludeId) } : {}),
      },
    });
  }

  async update(
    record: PopulationRecord,
    expectedVersion: number,
  ): Promise<boolean> {
    const props = record.toPrimitives();

    const result = await this.repository
      .createQueryBuilder()
      .update(PopulationRecordOrmEntity)
      .set({
        value: props.value,
        referenceYear: props.referenceYear,
        sourceId: props.sourceId,
        status: props.status,
        rejectionReason: props.rejectionReason,
        verifiedBy: props.verifiedBy,
        version: () => '"version" + 1',
        updatedAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('id = :id', { id: props.id })
      .andWhere('version = :version', {
        version: expectedVersion,
      })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) === 1;
  }

  async softDelete(
    id: string,
    expectedVersion: number,
  ): Promise<boolean> {
    const result = await this.repository
      .createQueryBuilder()
      .update(PopulationRecordOrmEntity)
      .set({
        deletedAt: () => 'CURRENT_TIMESTAMP',
        updatedAt: () => 'CURRENT_TIMESTAMP',
        version: () => '"version" + 1',
      })
      .where('id = :id', { id })
      .andWhere('version = :version', {
        version: expectedVersion,
      })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) === 1;
  }
}