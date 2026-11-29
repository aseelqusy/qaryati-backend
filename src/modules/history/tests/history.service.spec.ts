import { NotFoundException } from '@nestjs/common';
import type { CurrentUserPayload } from '../../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { HistoryService } from '../history.service';

const villageId = 'a780147e-5295-4a54-8d2e-bad07d39a541';

const actor = (role: CurrentUserPayload['role']): CurrentUserPayload => ({
  sub: 'user-1',
  email: 'user@qaryati.local',
  role,
});

const pagination = (page: number, size: number) => {
  const dto = new PaginationQueryDto();
  dto.page = page;
  dto.size = size;
  return dto;
};

function setup() {
  const events = { findByVillage: jest.fn().mockResolvedValue([]) };
  const villages = {
    exists: jest.fn().mockResolvedValue(true),
    findOne: jest.fn(),
  };
  const dataSource = {
    getRepository: jest.fn().mockReturnValue(villages),
    transaction: jest.fn(),
  };
  const audit = { record: jest.fn() };

  const service = new HistoryService(
    events as never,
    dataSource as never,
    audit as never,
  );

  return { service, events, villages, dataSource, audit };
}

describe('HistoryService', () => {
  describe('listHistoricalEvents', () => {
    it('passes the page and offset through to the repository', async () => {
      const { service, events } = setup();

      await service.listHistoricalEvents(villageId, pagination(3, 10));

      expect(events.findByVillage).toHaveBeenCalledWith(villageId, {
        includeUnverified: false,
        limit: 10,
        offset: 20,
      });
    });

    it('hides pending records from anonymous callers', async () => {
      const { service, events } = setup();

      await service.listHistoricalEvents(villageId, pagination(1, 20));

      expect(events.findByVillage).toHaveBeenCalledWith(
        villageId,
        expect.objectContaining({ includeUnverified: false }),
      );
    });

    it('hides pending records from viewers', async () => {
      const { service, events } = setup();

      await service.listHistoricalEvents(
        villageId,
        pagination(1, 20),
        actor('viewer'),
      );

      expect(events.findByVillage).toHaveBeenCalledWith(
        villageId,
        expect.objectContaining({ includeUnverified: false }),
      );
    });

    it.each(['editor', 'verifier', 'admin'] as const)(
      'shows pending records to %s',
      async (role) => {
        const { service, events } = setup();

        await service.listHistoricalEvents(
          villageId,
          pagination(1, 20),
          actor(role),
        );

        expect(events.findByVillage).toHaveBeenCalledWith(
          villageId,
          expect.objectContaining({ includeUnverified: true }),
        );
      },
    );

    it('maps repository rows into response objects', async () => {
      const { service, events } = setup();
      events.findByVillage.mockResolvedValue([
        {
          id: 'event-1',
          villageId,
          title: 'Event',
          description: null,
          eventYear: 1950,
          sourceId: 'source-1',
          status: 'verified',
          createdBy: null,
          version: 1,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          updatedAt: new Date('2026-01-01T00:00:00Z'),
        },
      ]);

      const [event] = await service.listHistoricalEvents(
        villageId,
        pagination(1, 20),
      );

      expect(event.id).toBe('event-1');
      expect(event.eventYear).toBe(1950);
    });

    it('throws when the village does not exist', async () => {
      const { service, events, villages } = setup();
      villages.exists.mockResolvedValue(false);

      await expect(
        service.listHistoricalEvents(villageId, pagination(1, 20)),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(events.findByVillage).not.toHaveBeenCalled();
    });
  });

  describe('getOverview', () => {
        it('returns the overview with its version', async () => {
      const { service, villages } = setup();
      villages.findOne.mockResolvedValue({
        id: villageId,
        historyOverview: 'نبذة تاريخية',
        historyOverviewSourceId: 'source-1',
        version: 4,
      });

      await expect(service.getOverview(villageId)).resolves.toEqual({
        villageId,
        historyOverview: 'نبذة تاريخية',
        sourceId: 'source-1',
        version: 4,
      });
    });

       it('returns null when the village has no overview', async () => {
      const { service, villages } = setup();
      villages.findOne.mockResolvedValue({
        id: villageId,
        historyOverview: undefined,
        version: 1,
      });

      await expect(service.getOverview(villageId)).resolves.toEqual({
        villageId,
        historyOverview: null,
        sourceId: null,
        version: 1,
      });
    });

    it('throws when the village does not exist', async () => {
      const { service, villages } = setup();
      villages.findOne.mockResolvedValue(null);

      await expect(service.getOverview(villageId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
