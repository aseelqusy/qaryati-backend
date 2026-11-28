import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { SourceEntity } from '../../modules/sources/entities/source.entity';
import { VillageEntity } from '../../modules/villages/entities/village.entity';
import type { HeritageItemRecord } from '../repositories/heritage-items.repository';
import { HeritageItemsService } from '../heritage-items.service';

const villageId = 'a780147e-5295-4a54-8d2e-bad07d39a541';
const itemId = 'c430b7dd-ecb4-4dcf-8723-33423b2186d3';

const actor = (
  role: CurrentUserPayload['role'] = 'editor',
  sub = 'user-1',
): CurrentUserPayload => ({ sub, email: 'user@qaryati.local', role });

const item = (
  overrides: Partial<HeritageItemRecord> = {},
): HeritageItemRecord => ({
  id: itemId,
  villageId,
  type: 'craft',
  name: 'تطريز',
  description: null,
  sourceId: null,
  createdBy: 'user-1',
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

function setup() {
  const items = {
    findByVillage: jest.fn(),
    findByIdForUpdate: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  const villageRepository = { exists: jest.fn().mockResolvedValue(true) };
  const sourceRepository = { exists: jest.fn().mockResolvedValue(true) };

  const manager = {
    getRepository: jest.fn((entity: unknown) => {
      if (entity === SourceEntity) return sourceRepository;
      if (entity === VillageEntity) return villageRepository;
      throw new Error('Unexpected entity requested in test');
    }),
  };

  const dataSource = {
    transaction: jest.fn(async (work: (m: unknown) => unknown) => work(manager)),
  };

  const audit = { record: jest.fn().mockResolvedValue(undefined) };

  const service = new HeritageItemsService(
    items as never,
    dataSource as never,
    audit as never,
  );

  return { service, items, villageRepository, sourceRepository, audit };
}

describe('HeritageItemsService', () => {
  describe('create', () => {
    it('trims the name and audits the item', async () => {
      const { service, items, audit } = setup();
      items.create.mockResolvedValue(item());

      const created = await service.create(
        villageId,
        { type: 'craft', name: '  تطريز  ' },
        actor(),
      );

      expect(items.create).toHaveBeenCalledWith(
        villageId,
        expect.objectContaining({ type: 'craft', name: 'تطريز' }),
        'user-1',
        expect.anything(),
      );
      expect(created.type).toBe('craft');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'create',
          entity: 'heritage_items',
        }),
        expect.anything(),
      );
    });

    it('rejects an unknown village', async () => {
      const { service, items, villageRepository } = setup();
      villageRepository.exists.mockResolvedValue(false);

      await expect(
        service.create(villageId, { type: 'food', name: 'كنافة' }, actor()),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(items.create).not.toHaveBeenCalled();
    });

    it('rejects a missing source', async () => {
      const { service, items, sourceRepository } = setup();
      sourceRepository.exists.mockResolvedValue(false);

      await expect(
        service.create(
          villageId,
          { type: 'food', name: 'كنافة', sourceId: 'd0f4c1a8-0e8d-4a0b-9a4f-1a2b3c4d5e6f' },
          actor(),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(items.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('requires at least one editable field', async () => {
      const { service } = setup();

      await expect(
        service.update(itemId, { expectedVersion: 1 }, actor()),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('returns 409 on a stale version', async () => {
      const { service, items } = setup();
      items.findByIdForUpdate.mockResolvedValue(item({ version: 3 }));

      await expect(
        service.update(itemId, { name: 'اسم جديد', expectedVersion: 1 }, actor()),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(items.update).not.toHaveBeenCalled();
    });

    it('stops editors from editing items they did not create', async () => {
      const { service, items } = setup();
      items.findByIdForUpdate.mockResolvedValue(
        item({ createdBy: 'someone-else' }),
      );

      await expect(
        service.update(itemId, { name: 'اسم جديد', expectedVersion: 1 }, actor()),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('remove', () => {
    it('is restricted to admins', async () => {
      const { service, items } = setup();

      await expect(
        service.remove(itemId, 1, actor('editor')),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(items.softDelete).not.toHaveBeenCalled();
    });

    it('soft deletes and audits the removal', async () => {
      const { service, items, audit } = setup();
      items.findByIdForUpdate.mockResolvedValue(item());
      items.softDelete.mockResolvedValue(true);

      await service.remove(itemId, 1, actor('admin'));

      expect(items.softDelete).toHaveBeenCalledWith(
        itemId,
        1,
        expect.anything(),
      );
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'delete',
          entity: 'heritage_items',
          after: null,
        }),
        expect.anything(),
      );
    });
  });
});
