
import {
  IsEmail,
  IsIn,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsIn(['viewer', 'editor', 'verifier', 'admin'])
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}
