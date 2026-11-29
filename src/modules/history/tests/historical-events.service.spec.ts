import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { SourceEntity } from '../../modules/sources/entities/source.entity';
import { VillageEntity } from '../../modules/villages/entities/village.entity';
import type { HistoricalEventRecord } from '../repositories/historical-events.repository';
import { HistoricalEventsService } from '../historical-events.service';

const villageId = 'a780147e-5295-4a54-8d2e-bad07d39a541';
const eventId = 'fad6bd4f-2d73-45f0-8cf5-b911fdb7e61d';
const sourceId = 'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0';

const actor = (
  role: CurrentUserPayload['role'] = 'editor',
  sub = 'user-1',
): CurrentUserPayload => ({ sub, email: 'user@qaryati.local', role });

const event = (
  overrides: Partial<HistoricalEventRecord> = {},
): HistoricalEventRecord => ({
  id: eventId,
  villageId,
  title: 'حدث',
  description: null,
  eventYear: 1950,
  sourceId,
  status: 'pending',
  createdBy: 'user-1',
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

function setup() {
  const events = {
    findByVillage: jest.fn(),
    findById: jest.fn(),
    findByIdForUpdate: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    review: jest.fn(),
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

  const service = new HistoricalEventsService(
    events as never,
    dataSource as never,
    audit as never,
  );

  return {
    service,
    events,
    villageRepository,
    sourceRepository,
    manager,
    dataSource,
    audit,
  };
}

describe('HistoricalEventsService', () => {
  describe('create', () => {
    it('records the event and writes an audit entry', async () => {
      const { service, events, audit } = setup();
      events.create.mockResolvedValue(event());

      const created = await service.create(
        villageId,
        { title: '  حدث جديد  ', sourceId },
        actor(),
      );

      expect(events.create).toHaveBeenCalledWith(
        expect.objectContaining({
          villageId,
          title: 'حدث جديد',
          sourceId,
          createdBy: 'user-1',
        }),
        expect.anything(),
      );
      expect(created.id).toBe(eventId);
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'create',
          entity: 'historical_events',
          userId: 'user-1',
        }),
        expect.anything(),
      );
    });

    it('rejects an unknown village before inserting', async () => {
      const { service, events, villageRepository } = setup();
      villageRepository.exists.mockResolvedValue(false);

      await expect(
        service.create(villageId, { title: 'حدث', sourceId }, actor()),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(events.create).not.toHaveBeenCalled();
    });

    it('rejects a source that no longer exists', async () => {
      const { service, events, sourceRepository } = setup();
      sourceRepository.exists.mockResolvedValue(false);

      await expect(
        service.create(villageId, { title: 'حدث', sourceId }, actor()),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(events.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('requires at least one editable field', async () => {
      const { service } = setup();

      await expect(
        service.update(eventId, { expectedVersion: 1 }, actor()),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('returns 409 when the version is stale', async () => {
      const { service, events } = setup();
      events.findByIdForUpdate.mockResolvedValue(event({ version: 2 }));

      await expect(
        service.update(
          eventId,
          { title: 'عنوان محدث', expectedVersion: 1 },
          actor(),
        ),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(events.update).not.toHaveBeenCalled();
    });

    it('stops editors from editing records they did not create', async () => {
      const { service, events } = setup();
      events.findByIdForUpdate.mockResolvedValue(
        event({ createdBy: 'someone-else' }),
      );

      await expect(
        service.update(
          eventId,
          { title: 'عنوان محدث', expectedVersion: 1 },
          actor('editor'),
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('sends the record back to pending after an edit', async () => {
      const { service, events } = setup();
      events.findByIdForUpdate.mockResolvedValue(event({ status: 'verified' }));
      events.update.mockResolvedValue(event({ status: 'pending', version: 2 }));

      const updated = await service.update(
        eventId,
        { title: '  عنوان محدث  ', expectedVersion: 1 },
        actor('verifier'),
      );

      expect(events.update).toHaveBeenCalledWith(
        eventId,
        expect.objectContaining({ title: 'عنوان محدث', status: 'pending' }),
        1,
        expect.anything(),
      );
      expect(updated.version).toBe(2);
    });
  });

  describe('review', () => {
    it('rejects reviewing a record that is not pending', async () => {
      const { service, events } = setup();
      events.findByIdForUpdate.mockResolvedValue(
        event({ status: 'verified' }),
      );

      await expect(
        service.review(eventId, 'verified', 1, actor('verifier')),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('audits the review decision', async () => {
      const { service, events, audit } = setup();
      events.findByIdForUpdate.mockResolvedValue(event());
      events.review.mockResolvedValue(event({ status: 'rejected', version: 2 }));

      await service.review(eventId, 'rejected', 1, actor('verifier'), 'مصدر ضعيف');

      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'rejected',
          after: expect.objectContaining({ rejectionReason: 'مصدر ضعيف' }),
        }),
        expect.anything(),
      );
    });
  });

  describe('remove', () => {
    it('is restricted to admins', async () => {
      const { service, events } = setup();

      for (const role of ['editor', 'verifier', 'viewer'] as const) {
        await expect(
          service.remove(eventId, 1, actor(role)),
        ).rejects.toBeInstanceOf(ForbiddenException);
      }

      expect(events.softDelete).not.toHaveBeenCalled();
    });

    it('soft deletes and audits the removal', async () => {
      const { service, events, audit } = setup();
      events.findByIdForUpdate.mockResolvedValue(event({ version: 3 }));
      events.softDelete.mockResolvedValue(true);

      await service.remove(eventId, 3, actor('admin'));

      expect(events.softDelete).toHaveBeenCalledWith(
        eventId,
        3,
        expect.anything(),
      );
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'delete', after: null }),
        expect.anything(),
      );
    });

    it('returns 409 when the delete token is stale', async () => {
      const { service, events } = setup();
      events.findByIdForUpdate.mockResolvedValue(event({ version: 2 }));

      await expect(
        service.remove(eventId, 1, actor('admin')),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(events.softDelete).not.toHaveBeenCalled();
    });
  });
});
