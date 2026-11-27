
import { Injectable } from '@nestjs/common';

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
  abstract record(entry: AuditRecord): Promise<void>;
}

@Injectable()
export class NoopAuditService extends AuditService {
  async record(_entry: AuditRecord): Promise<void> {

  }
}
