import { ApiPropertyOptional } from '@nestjs/swagger';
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
  ValidateIf,
} from 'class-validator';

export class UpdateSourceDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(255)
  @ApiPropertyOptional({"type":"string","maxLength":255,"pattern":"\\S"})
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @ApiPropertyOptional({"type":"string","maxLength":255,"nullable":true})
  author?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @ApiPropertyOptional({"type":"string","maxLength":255,"nullable":true})
  publisher?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(new Date().getFullYear())
  @ApiPropertyOptional({"type":"integer","minimum":1,"maximum":2026,"nullable":true})
  year?: number | null;

  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  @ApiPropertyOptional({"type":"string","format":"uri","nullable":true})
  url?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(50)
  @ApiPropertyOptional({"type":"string","maxLength":50,"pattern":"\\S"})
  sourceType?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(5)
  @ApiPropertyOptional({"type":"integer","minimum":1,"maximum":5})
  reliability?: number;
}