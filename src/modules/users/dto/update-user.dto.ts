
import {
  IsEmail,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateUserDto {
  @IsString()
  @IsEmail()
  @MaxLength(255)
  email: string;
}
