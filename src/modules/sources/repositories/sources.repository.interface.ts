import { SourceEntity } from '../entities/source.entity';

export const SOURCES_REPOSITORY = Symbol('SOURCES_REPOSITORY');

export type CreateSourceData = Pick<
  SourceEntity,
  'title' | 'author' | 'publisher' | 'year' |
  'url' | 'sourceType' | 'reliability' | 'createdBy'
>;

export type UpdateSourceData = Partial<
  Omit<CreateSourceData, 'createdBy'>
>;

export interface SourcesRepository {
  create(data: CreateSourceData): Promise<SourceEntity>;

  findAll(
    page: number,
    size: number,
  ): Promise<[SourceEntity[], number]>;

  findById(id: string): Promise<SourceEntity | null>;

  update(
    id: string,
    data: UpdateSourceData,
  ): Promise<boolean>;

  softDelete(id: string): Promise<boolean>;
}