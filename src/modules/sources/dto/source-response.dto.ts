import { SourceEntity } from '../entities/source.entity';

export class SourceResponseDto {
  id!: string;
  title!: string;
  author!: string | null;
  publisher!: string | null;
  year!: number | null;
  url!: string | null;
  sourceType!: string;
  reliability!: number;
  createdAt!: Date;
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

