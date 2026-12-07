import {
  IsEmail,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'Registered user email address',
    example: 'admin@example.com',
    format: 'email',
    maxLength: 255,
  })
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'ExamplePassword123!',
    format: 'password',
    minLength: 1,
    maxLength: 128,
    writeOnly: true,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password: string;
}