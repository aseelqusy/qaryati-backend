import { PopulationStatus } from './population-status.enum';

import {
  PopulationRules,
  PopulationRuleError,
} from '../services/population.rules';

export interface PopulationRecordProps {
  id: string;
  villageId: string;
  value: number;
  referenceYear: number;
  sourceId: string;
  status: PopulationStatus;
  rejectionReason: string | null;
  version: number;
  verifiedBy: string | null;
  createdBy: string | null;
  updatedAt?: Date;
}

export class PopulationRecord {
  constructor(
    private readonly props: PopulationRecordProps,
  ) {
    PopulationRules.validateValue(props.value);

    PopulationRules.validateYear(props.referenceYear);

    PopulationRules.validateSource(props.sourceId);
  }

  static create(
    id: string,
    villageId: string,
    value: number,
    referenceYear: number,
    sourceId: string,
    createdBy: string,
  ): PopulationRecord {
    return new PopulationRecord({
      id,
      villageId,
      value,
      referenceYear,
      sourceId,
      status: PopulationStatus.PENDING,
      rejectionReason: null,
      version: 1,
      verifiedBy: null,
      createdBy,
    });
  }

  update(
    value: number,
    referenceYear: number,
    sourceId: string,
  ): void {
    PopulationRules.validateValue(value);
    PopulationRules.validateYear(referenceYear);
    PopulationRules.validateSource(sourceId);

    this.props.value = value;
    this.props.referenceYear = referenceYear;
    this.props.sourceId = sourceId;

    this.props.status = PopulationStatus.PENDING;
    this.props.verifiedBy = null;
    this.props.rejectionReason = null;
  }

  verify(userId: string): void {
    if (this.props.status !== PopulationStatus.PENDING) {
      throw new PopulationRuleError(
        'Only pending records can be verified',
      );
    }

    this.props.status = PopulationStatus.VERIFIED;
    this.props.verifiedBy = userId;
    this.props.rejectionReason = null;
  }

  reject(userId: string, reason: string): void {
    if (this.props.status !== PopulationStatus.PENDING) {
      throw new PopulationRuleError(
        'Only pending records can be rejected',
      );
    }

    PopulationRules.validateRejectionReason(reason);

    this.props.status = PopulationStatus.REJECTED;
    this.props.rejectionReason = reason.trim();
    this.props.verifiedBy = userId;
  }

  toPrimitives(): PopulationRecordProps {
    return { ...this.props };
  }
}