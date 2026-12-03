import {
  IsNotEmpty,
  IsString,
  Matches,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class RefreshTokenDto {
  @ApiProperty({
    description: 'Refresh token issued during login or token rotation',
    example: '0123456789abcdef'.repeat(4),
    minLength: 64,
    maxLength: 64,
    pattern: '^[a-f0-9]{64}$',
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-f0-9]{64}$/, {
    message: 'Invalid refresh token format',
  })
  refreshToken: string;
}