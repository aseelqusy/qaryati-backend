import {
  IsEmail,
  IsIn,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    description: 'User email address',
    example: 'editor@example.com',
    format: 'email',
    maxLength: 255,
  })
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty({
    description:
      'User password. Must contain between 8 and 128 characters and must not be a common password.',
    example: 'ExamplePassword123!',
    format: 'password',
    minLength: 8,
    maxLength: 128,
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @ApiProperty({
    description: 'Assigned user role',
    enum: ['viewer', 'editor', 'verifier', 'admin'],
    example: 'editor',
  })
  @IsIn(['viewer', 'editor', 'verifier', 'admin'])
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}