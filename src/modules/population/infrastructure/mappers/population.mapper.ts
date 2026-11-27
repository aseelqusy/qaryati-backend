import { PopulationRecord } from '../../domain/entities/population-record.entity';

import { PopulationRecordOrmEntity } from '../entities/population-record.orm-entity';

export class PopulationMapper {
  static toDomain(
    entity: PopulationRecordOrmEntity,
  ): PopulationRecord {
    return new PopulationRecord({
      id: entity.id,
      villageId: entity.villageId,
      value: entity.value,
      referenceYear: entity.referenceYear,
      sourceId: entity.sourceId,
      status: entity.status,
      rejectionReason: entity.rejectionReason ?? null,
      version: entity.version,
      verifiedBy: entity.verifiedBy ?? null,
      createdBy: entity.createdBy ?? null,
      updatedAt: entity.updatedAt,
    });
  }

  static toPersistence(
    record: PopulationRecord,
  ): PopulationRecordOrmEntity {
    const props = record.toPrimitives();

    const entity = new PopulationRecordOrmEntity();

    entity.id = props.id;
    entity.villageId = props.villageId;
    entity.value = props.value;
    entity.referenceYear = props.referenceYear;
    entity.sourceId = props.sourceId;
    entity.status = props.status;
    entity.rejectionReason = props.rejectionReason;
    entity.version = props.version;
    entity.verifiedBy = props.verifiedBy;
    entity.createdBy = props.createdBy ?? undefined;

    return entity;
  }
}