import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

export const HERITAGE_ITEM_TYPES = ['craft', 'food', 'practice'] as const;

export type HeritageItemType = (typeof HERITAGE_ITEM_TYPES)[number];

export class CreateHeritageItemDto {
  @ApiProperty({ enum: HERITAGE_ITEM_TYPES, example: 'craft' })
  @IsIn(HERITAGE_ITEM_TYPES)
  type!: HeritageItemType;

  @ApiProperty({ minLength: 1, maxLength: 255, example: 'التطريز' })
  @IsString()
  @MinLength(1)
  @Matches(/\S/, { message: 'name must not be blank' })
  @MaxLength(255)
  name!: string;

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
