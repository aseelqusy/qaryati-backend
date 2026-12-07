import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserRoleDto {
  @ApiProperty({
    description: 'New user role',
    enum: ['viewer', 'editor', 'verifier', 'admin'],
    example: 'verifier',
  })
  @IsIn(['viewer', 'editor', 'verifier', 'admin'])
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}