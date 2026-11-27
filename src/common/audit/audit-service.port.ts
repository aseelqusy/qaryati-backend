
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

export interface AuditRecord {
  userId: string | null;
  action: string;
  entity: string;
  entityId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  requestId: string;
}

export abstract class AuditService {
  abstract record(
    entry: AuditRecord,
    manager: EntityManager,
  ): Promise<void>;
}

@Injectable()
export class NoopAuditService extends AuditService {
  async record(
    _entry: AuditRecord,
    _manager: EntityManager,
  ): Promise<void> {
    // Intentionally does nothing.
    // Used as a temporary implementation.
  }
}
