import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager } from 'typeorm';
import { Repository } from 'typeorm';
import { VillageEntity } from '../entities/village.entity';
import {
  VillageNameEntity,
  VillageNameType,
} from '../entities/village-name.entity';
import { IVillageNamesRepository } from './village-names.repository.interface';

@Injectable()
export class TypeOrmVillageNamesRepository implements IVillageNamesRepository {
  constructor(
    @InjectRepository(VillageNameEntity)
    private readonly nameRepo: Repository<VillageNameEntity>,
    @InjectRepository(VillageEntity)
    private readonly villageRepo: Repository<VillageEntity>,
  ) {}

  async villageExists(id: string): Promise<boolean> {
    const count = await this.villageRepo.count({ where: { id } });
    return count > 0;
  }

  async sourceExists(id: string): Promise<boolean> {
    const rows: unknown[] = await this.nameRepo.manager.query(
      'SELECT 1 FROM "sources" WHERE "id" = $1 AND "deleted_at" IS NULL LIMIT 1',
      [id],
    );
    return rows.length > 0;
  }

  findByVillageId(
    villageId: string,
    nameType?: VillageNameType,
  ): Promise<VillageNameEntity[]> {
    return this.nameRepo.find({
      where: nameType ? { villageId, nameType } : { villageId },
      order: { nameType: 'ASC', name: 'ASC' },
    });
  }

  findById(id: string): Promise<VillageNameEntity | null> {
    return this.nameRepo.findOne({ where: { id } });
  }

  findDuplicate(
    villageId: string,
    name: string,
    nameType: VillageNameType,
  ): Promise<VillageNameEntity | null> {
    return this.nameRepo.findOne({
      where: { villageId, name, nameType },
    });
  }

  create(
    data: Partial<VillageNameEntity>,
    manager?: EntityManager,
  ): Promise<VillageNameEntity> {
    const repo = manager
      ? manager.getRepository(VillageNameEntity)
      : this.nameRepo;
    const entity = repo.create(data);
    return repo.save(entity);
  }

  save(
    entity: VillageNameEntity,
    manager?: EntityManager,
  ): Promise<VillageNameEntity> {
    const repo = manager
      ? manager.getRepository(VillageNameEntity)
      : this.nameRepo;
    return repo.save(entity);
  }

  async delete(id: string, manager?: EntityManager): Promise<void> {
    const repo = manager
      ? manager.getRepository(VillageNameEntity)
      : this.nameRepo;
    await repo.delete(id);
  }
}