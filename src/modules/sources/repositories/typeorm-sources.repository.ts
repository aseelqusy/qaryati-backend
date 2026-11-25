import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { SourceEntity } from '../entities/source.entity';

import {
  SourcesRepository,
  CreateSourceData,
  UpdateSourceData,
} from './sources.repository.interface';

@Injectable()
export class TypeOrmSourcesRepository
  implements SourcesRepository
{
  constructor(
    @InjectRepository(SourceEntity)
    private readonly repository: Repository<SourceEntity>,
  ) {}

  async create(data: CreateSourceData): Promise<SourceEntity> {
    const source = this.repository.create(data);
    return this.repository.save(source);
  }

  async findAll(
    page: number,
    size: number,
  ): Promise<[SourceEntity[], number]> {
    return this.repository.findAndCount({
      skip: (page - 1) * size,
      take: size,
      order: {
        createdAt: 'DESC',
        id: 'DESC',
      },
    });
  }

  async findById(id: string): Promise<SourceEntity | null> {
    return this.repository.findOneBy({ id });
  }

  async update(
    id: string,
    data: UpdateSourceData,
  ): Promise<boolean> {
    const result = await this.repository.update(
      { id, deletedAt: IsNull() },
      data,
    );

    return (result.affected ?? 0) > 0;
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.repository.softDelete({
      id,
      deletedAt: IsNull(),
    });

    return (result.affected ?? 0) > 0;
  }
}