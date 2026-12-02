import {
  IsEmail,
  IsIn,
  IsString,
  MinLength,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    description: 'User email address',
    example: 'editor@example.com',
    format: 'email',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'ExamplePassword123!',
    format: 'password',
    minLength: 8,
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({
    description: 'Assigned user role',
    enum: ['viewer', 'editor', 'verifier', 'admin'],
    example: 'editor',
  })
  @IsIn(['viewer', 'editor', 'verifier', 'admin'])
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}