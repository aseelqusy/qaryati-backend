import {
  IsEmail,
  IsString,
  MaxLength,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiProperty({
    description: 'New user email address',
    example: 'updated@example.com',
    format: 'email',
    maxLength: 255,
  })
  @IsString()
  @IsEmail()
  @MaxLength(255)
  email: string;
}