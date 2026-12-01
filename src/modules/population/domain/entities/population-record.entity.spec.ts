
import { PopulationRecord } from './population-record.entity';
import { PopulationStatus } from './population-status.enum';

import { PopulationRuleError } from '../services/population.rules';

describe('PopulationRecord', () => {
  let record: PopulationRecord;

  beforeEach(() => {
    record = PopulationRecord.create(
      'record-1',
      'village-1',
      5000,
      2020,
      'source-1',
      'editor-1',
    );
  });

  it('should create a pending population record', () => {
    expect(record.toPrimitives()).toEqual({
      id: 'record-1',
      villageId: 'village-1',
      value: 5000,
      referenceYear: 2020,
      sourceId: 'source-1',
      status: PopulationStatus.PENDING,
      rejectionReason: null,
      version: 1,
      verifiedBy: null,
      createdBy: 'editor-1',
    });
  });

  it('should reject creation with invalid population', () => {
    expect(() =>
      PopulationRecord.create(
        'record-2',
        'village-1',
        -500,
        2020,
        'source-1',
        'editor-1',
      ),
    ).toThrow(PopulationRuleError);
  });

  it('should verify a pending record', () => {
    record.verify('verifier-1');

    const props = record.toPrimitives();

    expect(props.status).toBe(
      PopulationStatus.VERIFIED,
    );

    expect(props.verifiedBy).toBe('verifier-1');
    expect(props.rejectionReason).toBeNull();
  });

  it('should reject a pending record with a reason', () => {
    record.reject(
      'verifier-1',
      '  Incorrect data  ',
    );

    const props = record.toPrimitives();

    expect(props.status).toBe(
      PopulationStatus.REJECTED,
    );

    expect(props.rejectionReason).toBe(
      'Incorrect data',
    );

    expect(props.verifiedBy).toBe('verifier-1');
  });

  it('should reject an empty rejection reason', () => {
    expect(() =>
      record.reject('verifier-1', '   '),
    ).toThrow(PopulationRuleError);

    expect(record.toPrimitives().status).toBe(
      PopulationStatus.PENDING,
    );
  });

  it('should not verify an already verified record', () => {
    record.verify('verifier-1');

    expect(() =>
      record.verify('verifier-2'),
    ).toThrow(PopulationRuleError);
  });

  it('should not verify a rejected record', () => {
    record.reject('verifier-1', 'Incorrect data');

    expect(() =>
      record.verify('verifier-2'),
    ).toThrow(PopulationRuleError);
  });

  it('should not reject a verified record', () => {
    record.verify('verifier-1');

    expect(() =>
      record.reject('verifier-2', 'Incorrect data'),
    ).toThrow(PopulationRuleError);
  });

  it('should reset verified records to pending after update', () => {
    record.verify('verifier-1');

    record.update(6000, 2021, 'source-2');

    const props = record.toPrimitives();

    expect(props.value).toBe(6000);
    expect(props.referenceYear).toBe(2021);
    expect(props.sourceId).toBe('source-2');

    expect(props.status).toBe(
      PopulationStatus.PENDING,
    );

    expect(props.verifiedBy).toBeNull();
    expect(props.rejectionReason).toBeNull();
  });

  it('should reset rejected records to pending after update', () => {
    record.reject('verifier-1', 'Incorrect data');

    record.update(5500, 2020, 'source-2');

    const props = record.toPrimitives();

    expect(props.status).toBe(
      PopulationStatus.PENDING,
    );

    expect(props.rejectionReason).toBeNull();
    expect(props.verifiedBy).toBeNull();
  });

  it('should reject invalid updates without changing the record', () => {
    const before = record.toPrimitives();

    expect(() =>
      record.update(-100, 2020, 'source-1'),
    ).toThrow(PopulationRuleError);

    expect(record.toPrimitives()).toEqual(before);
  });

  it('should return a copy of the record properties', () => {
    const props = record.toPrimitives();

    props.value = 9999;

    expect(record.toPrimitives().value).toBe(5000);
  });
});
