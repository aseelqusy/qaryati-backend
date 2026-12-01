import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  Max,
  MaxLength,
  IsUrl,
  Matches,
} from 'class-validator';

export class CreateSourceDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(255)
  @ApiProperty({"type":"string","maxLength":255,"pattern":"\\S"})
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @ApiPropertyOptional({"type":"string","maxLength":255,"nullable":true})
  author?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @ApiPropertyOptional({"type":"string","maxLength":255,"nullable":true})
  publisher?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(new Date().getFullYear())
  @ApiPropertyOptional({"type":"integer","minimum":1,"maximum":2026,"nullable":true})
  year?: number;

  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  @ApiPropertyOptional({"type":"string","format":"uri","nullable":true})
  url?: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(50)
  @ApiProperty({"type":"string","maxLength":50,"pattern":"\\S"})
  sourceType!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  @ApiProperty({"type":"integer","minimum":1,"maximum":5})
  reliability!: number;
}
