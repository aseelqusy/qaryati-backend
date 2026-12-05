import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProblemDetailsDto {
  @ApiProperty({
    example: 'about:blank',
    description: 'URI identifying the problem type.',
  })
  type: string;

  @ApiProperty({
    example: 'Unauthorized',
    description: 'Short summary of the problem.',
  })
  title: string;

  @ApiProperty({
    example: 401,
    description: 'HTTP status code.',
  })
  status: number;

  @ApiProperty({
    example: 'Invalid credentials',
    description: 'Human-readable explanation of the problem.',
  })
  detail: string;

  @ApiProperty({
    example: '/api/v1/auth/login',
    description: 'Request path associated with the problem.',
  })
  instance: string;

  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Request correlation ID.',
  })
  requestId?: string;

  @ApiPropertyOptional({
    type: [String],
    example: [
      'email must be an email',
      'password should not be empty',
    ],
    description: 'Individual validation errors, when available.',
  })
  errors?: string[];
}