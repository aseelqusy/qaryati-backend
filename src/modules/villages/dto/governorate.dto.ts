import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateGovernorateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameEn: string;
}

export class UpdateGovernorateDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameEn?: string;
}

export class GovernorateResponseDto {
  id: string;
  nameAr: string;
  nameEn: string;
  createdAt: Date;
  updatedAt: Date;
}