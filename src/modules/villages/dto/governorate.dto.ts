import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateGovernorateDto {
  @ApiProperty({
    example: 'رام الله والبيرة',
    maxLength: 150,
    description: 'Arabic name of the governorate',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr: string;

  @ApiProperty({
    example: 'Ramallah and Al-Bireh',
    maxLength: 150,
    description: 'English name of the governorate',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameEn: string;
}

export class UpdateGovernorateDto {
  @ApiPropertyOptional({
    example: 'رام الله والبيرة',
    maxLength: 150,
    description: 'Arabic name of the governorate',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr?: string;

  @ApiPropertyOptional({
    example: 'Ramallah and Al-Bireh',
    maxLength: 150,
    description: 'English name of the governorate',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameEn?: string;
}

export class GovernorateResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'رام الله والبيرة' })
  nameAr: string;

  @ApiProperty({ example: 'Ramallah and Al-Bireh' })
  nameEn: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}