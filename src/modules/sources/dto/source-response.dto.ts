import { ApiProperty } from '@nestjs/swagger';
import { SourceEntity } from '../entities/source.entity';

export class SourceResponseDto {
  @ApiProperty({"type":"string","format":"uuid"})
  id!: string;
  @ApiProperty({"type":"string","maxLength":255,"pattern":"\\S"})
  title!: string;
  @ApiProperty({"type":"string","maxLength":255,"nullable":true})
  author!: string | null;
  @ApiProperty({"type":"string","maxLength":255,"nullable":true})
  publisher!: string | null;
  @ApiProperty({"type":"integer","minimum":1,"maximum":2026,"nullable":true})
  year!: number | null;
  @ApiProperty({"type":"string","format":"uri","nullable":true})
  url!: string | null;
  @ApiProperty({"type":"string","maxLength":50,"pattern":"\\S"})
  sourceType!: string;
  @ApiProperty({"type":"integer","minimum":1,"maximum":5})
  reliability!: number;
  @ApiProperty({"type":"string","format":"date-time"})
  createdAt!: Date;
  @ApiProperty({"type":"string","format":"date-time"})
  updatedAt!: Date;

  static fromEntity(source: SourceEntity): SourceResponseDto {
    return {
      id: source.id,
      title: source.title,
      author: source.author ?? null,
      publisher: source.publisher ?? null,
      year: source.year ?? null,
      url: source.url ?? null,
      sourceType: source.sourceType,
      reliability: source.reliability,
      createdAt: source.createdAt,
      updatedAt: source.updatedAt,
    };
  }
}
