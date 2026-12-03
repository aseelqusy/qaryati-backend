import { ApiProperty } from '@nestjs/swagger';

export class AuthResponseDto {
  @ApiProperty({
    description: 'JWT access token used for authenticated requests',
    example: 'eyJhbGciOiJIUzI1NiJ9.example.signature',
  })
  accessToken: string;

  @ApiProperty({
    description: 'Refresh token used to renew authentication tokens',
    example: '0123456789abcdef'.repeat(4),
    minLength: 64,
    maxLength: 64,
    pattern: '^[a-f0-9]{64}$',
  })
  refreshToken: string;
}