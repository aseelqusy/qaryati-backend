import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({
    description: 'Unique user identifier',
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'User email address',
    format: 'email',
    example: 'editor@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Current user role',
    enum: ['viewer', 'editor', 'verifier', 'admin'],
    example: 'editor',
  })
  role: 'viewer' | 'editor' | 'verifier' | 'admin';

  @ApiProperty({
    description: 'Current account activation status',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Account creation timestamp',
    type: String,
    format: 'date-time',
    example: '2026-12-02T10:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last account update timestamp',
    type: String,
    format: 'date-time',
    example: '2026-12-02T11:00:00.000Z',
  })
  updatedAt: Date;
}