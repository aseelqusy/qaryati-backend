import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';
import { ExpectedVersionDto } from '../../../common/dto/expected-version.dto';
import { HERITAGE_ITEM_TYPES } from './create-heritage-item.dto';
import type { HeritageItemType } from './create-heritage-item.dto';

export class UpdateHeritageItemDto extends ExpectedVersionDto {
  @ApiPropertyOptional({ enum: HERITAGE_ITEM_TYPES })
  @IsOptional()
  @IsIn(HERITAGE_ITEM_TYPES)
  type?: HeritageItemType;

  @ApiPropertyOptional({ minLength: 1, maxLength: 255 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @Matches(/\S/, { message: 'name must not be blank' })
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  sourceId?: string | null;
}
