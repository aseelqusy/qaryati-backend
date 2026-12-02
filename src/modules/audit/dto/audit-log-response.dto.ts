import { ApiProperty } from '@nestjs/swagger';

export class AuditLogResponseDto {
  @ApiProperty({
    description: 'Unique audit log identifier',
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Identifier of the user who performed the action',
    type: String,
    format: 'uuid',
    nullable: true,
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  userId: string | null;

  @ApiProperty({
    description: 'Recorded action',
    maxLength: 100,
    example: 'UPDATE_ROLE',
  })
  action: string;

  @ApiProperty({
    description: 'Affected entity',
    maxLength: 100,
    example: 'users',
  })
  entity: string;

  @ApiProperty({
    description: 'Identifier of the affected record',
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  entityId: string;

  @ApiProperty({
    description: 'Record values before the operation',
    type: 'object',
    additionalProperties: true,
    nullable: true,
    example: {
      role: 'viewer',
    },
  })
  before: Record<string, unknown> | null;

  @ApiProperty({
    description: 'Record values after the operation',
    type: 'object',
    additionalProperties: true,
    nullable: true,
    example: {
      role: 'editor',
    },
  })
  after: Record<string, unknown> | null;

  @ApiProperty({
    description: 'Correlation ID of the associated request',
    maxLength: 255,
    example: '550e8400-e29b-41d4-a716-446655440003',
  })
  requestId: string;

  @ApiProperty({
    description: 'Audit log creation timestamp',
    type: String,
    format: 'date-time',
    example: '2026-12-02T10:00:00.000Z',
  })
  createdAt: Date;
}