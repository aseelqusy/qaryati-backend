import { NotFoundException } from '@nestjs/common';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { VillageEntity } from '../../modules/villages/entities/village.entity';
import { HeritageService } from '../heritage.service';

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
  const landmarks = { findByVillage: jest.fn().mockResolvedValue([]) };
  const items = { findByVillage: jest.fn().mockResolvedValue([]) };
  const villages = { exists: jest.fn().mockResolvedValue(true) };

  const dataSource = {
    getRepository: jest.fn((entity: unknown) => {
      if (entity === VillageEntity) return villages;
      throw new Error('Unexpected entity requested in test');
    }),
  };

  const service = new HeritageService(
    landmarks as never,
    items as never,
    dataSource as never,
  );

  return { service, landmarks, items, villages, dataSource };
}

describe('HeritageService', () => {
  describe('listLandmarks', () => {
    it('passes size and offset through to the repository', async () => {
      const { service, landmarks } = setup();

      await service.listLandmarks(villageId, pagination(4, 25));

      expect(landmarks.findByVillage).toHaveBeenCalledWith(villageId, {
        includeUnverified: false,
        limit: 25,
        offset: 75,
      });
    });

    it('hides pending landmarks from anonymous callers', async () => {
      const { service, landmarks } = setup();

      await service.listLandmarks(villageId, pagination(1, 20));

      expect(landmarks.findByVillage).toHaveBeenCalledWith(
        villageId,
        expect.objectContaining({ includeUnverified: false }),
      );
    });

    it.each(['editor', 'verifier', 'admin'] as const)(
      'shows pending landmarks to %s',
      async (role) => {
        const { service, landmarks } = setup();

        await service.listLandmarks(villageId, pagination(1, 20), actor(role));

        expect(landmarks.findByVillage).toHaveBeenCalledWith(
          villageId,
          expect.objectContaining({ includeUnverified: true }),
        );
      },
    );

    it('keeps coordinates in the response', async () => {
      const { service, landmarks } = setup();
      landmarks.findByVillage.mockResolvedValue([
        {
          id: 'landmark-1',
          villageId,
          name: 'معلم',
          category: 'spring',
          description: null,
          sourceId: null,
          status: 'verified',
          location: { longitude: 35.21, latitude: 31.77 },
          createdBy: null,
          version: 1,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          updatedAt: new Date('2026-01-01T00:00:00Z'),
        },
      ]);

      const [landmark] = await service.listLandmarks(
        villageId,
        pagination(1, 20),
      );

      expect(landmark.location).toEqual({ longitude: 35.21, latitude: 31.77 });
    });

    it('throws when the village does not exist', async () => {
      const { service, landmarks, villages } = setup();
      villages.exists.mockResolvedValue(false);

      await expect(
        service.listLandmarks(villageId, pagination(1, 20)),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(landmarks.findByVillage).not.toHaveBeenCalled();
    });
  });

  describe('listHeritageItems', () => {
    it('passes size and offset through to the repository', async () => {
      const { service, items } = setup();

      await service.listHeritageItems(villageId, pagination(2, 100));

      expect(items.findByVillage).toHaveBeenCalledWith(villageId, {
        limit: 100,
        offset: 100,
      });
    });

    it('throws when the village does not exist', async () => {
      const { service, items, villages } = setup();
      villages.exists.mockResolvedValue(false);

      await expect(
        service.listHeritageItems(villageId, pagination(1, 20)),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(items.findByVillage).not.toHaveBeenCalled();
    });
  });
});
