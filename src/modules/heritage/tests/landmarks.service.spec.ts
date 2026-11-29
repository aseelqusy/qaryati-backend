import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { SourceEntity } from '../../modules/sources/entities/source.entity';
import { VillageEntity } from '../../modules/villages/entities/village.entity';
import type { LandmarkRecord } from '../repositories/landmarks.repository';
import { LandmarksService } from '../landmarks.service';

const villageId = 'a780147e-5295-4a54-8d2e-bad07d39a541';
const landmarkId = 'b38df01e-dc90-4ef0-89be-b52438c0a2cf';
const sourceId = 'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0';

const actor = (
  role: CurrentUserPayload['role'] = 'editor',
  sub = 'user-1',
): CurrentUserPayload => ({ sub, email: 'user@qaryati.local', role });

const landmark = (
  overrides: Partial<LandmarkRecord> = {},
): LandmarkRecord => ({
  id: landmarkId,
  villageId,
  name: 'معلم',
  category: 'spring',
  description: null,
  sourceId,
  status: 'pending',
  location: { longitude: 35.21, latitude: 31.77 },
  createdBy: 'user-1',
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

function setup() {
  const landmarks = {
    findByVillage: jest.fn(),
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

  const service = new LandmarksService(
    landmarks as never,
    dataSource as never,
    audit as never,
  );

  return { service, landmarks, villageRepository, sourceRepository, audit };
}

describe('LandmarksService', () => {
  describe('create', () => {
    it('stores coordinates and audits the landmark', async () => {
      const { service, landmarks, audit } = setup();
      landmarks.create.mockResolvedValue(landmark());

      await service.create(
        villageId,
        {
          name: '  عين  ',
          category: 'spring',
          sourceId,
          location: { longitude: 35.21, latitude: 31.77 },
        },
        actor(),
      );

      expect(landmarks.create).toHaveBeenCalledWith(
        villageId,
        expect.objectContaining({
          name: 'عين',
          location: { longitude: 35.21, latitude: 31.77 },
        }),
        'user-1',
        expect.anything(),
      );
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'create',
          entity: 'landmarks',
          after: expect.objectContaining({ id: landmarkId }),
        }),
        expect.anything(),
      );
    });

    it('allows a landmark without coordinates', async () => {
      const { service, landmarks } = setup();
      landmarks.create.mockResolvedValue(landmark({ location: null }));

      await service.create(villageId, { name: 'معلم', category: 'shrine' }, actor());

      expect(landmarks.create).toHaveBeenCalledWith(
        villageId,
        expect.objectContaining({ location: null, sourceId: null }),
        'user-1',
        expect.anything(),
      );
    });

    it('rejects an unknown village', async () => {
      const { service, landmarks, villageRepository } = setup();
      villageRepository.exists.mockResolvedValue(false);

      await expect(
        service.create(villageId, { name: 'معلم', category: 'spring' }, actor()),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(landmarks.create).not.toHaveBeenCalled();
    });

    it('rejects a missing source', async () => {
      const { service, landmarks, sourceRepository } = setup();
      sourceRepository.exists.mockResolvedValue(false);

      await expect(
        service.create(
          villageId,
          { name: 'معلم', category: 'spring', sourceId },
          actor(),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(landmarks.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('requires at least one editable field', async () => {
      const { service } = setup();

      await expect(
        service.update(landmarkId, { expectedVersion: 1 }, actor()),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('returns 409 on a stale version', async () => {
      const { service, landmarks } = setup();
      landmarks.findByIdForUpdate.mockResolvedValue(landmark({ version: 5 }));

      await expect(
        service.update(
          landmarkId,
          { name: 'اسم جديد', expectedVersion: 1 },
          actor(),
        ),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(landmarks.update).not.toHaveBeenCalled();
    });

    it('clears coordinates when location is null', async () => {
      const { service, landmarks } = setup();
      landmarks.findByIdForUpdate.mockResolvedValue(landmark());
      landmarks.update.mockResolvedValue(landmark({ location: null, version: 2 }));

      await service.update(
        landmarkId,
        { location: null, expectedVersion: 1 },
        actor(),
      );

      expect(landmarks.update).toHaveBeenCalledWith(
        landmarkId,
        expect.objectContaining({ location: null }),
        1,
        expect.anything(),
      );
    });

    it('keeps the stored coordinates when location is omitted', async () => {
      const { service, landmarks } = setup();
      landmarks.findByIdForUpdate.mockResolvedValue(landmark());
      landmarks.update.mockResolvedValue(landmark({ version: 2 }));

      await service.update(
        landmarkId,
        { name: 'اسم جديد', expectedVersion: 1 },
        actor(),
      );

      expect(landmarks.update).toHaveBeenCalledWith(
        landmarkId,
        expect.objectContaining({
          location: { longitude: 35.21, latitude: 31.77 },
        }),
        1,
        expect.anything(),
      );
    });

    it('stops editors from editing landmarks they did not create', async () => {
      const { service, landmarks } = setup();
      landmarks.findByIdForUpdate.mockResolvedValue(
        landmark({ createdBy: 'someone-else' }),
      );

      await expect(
        service.update(
          landmarkId,
          { name: 'اسم جديد', expectedVersion: 1 },
          actor('editor'),
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('review', () => {
    it('rejects reviewing a landmark that is not pending', async () => {
      const { service, landmarks } = setup();
      landmarks.findByIdForUpdate.mockResolvedValue(
        landmark({ status: 'verified' }),
      );

      await expect(
        service.review(landmarkId, 'verified', 1, actor('verifier')),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('audits the rejection reason', async () => {
      const { service, landmarks, audit } = setup();
      landmarks.findByIdForUpdate.mockResolvedValue(landmark());
      landmarks.review.mockResolvedValue(
        landmark({ status: 'rejected', version: 2 }),
      );

      await service.review(
        landmarkId,
        'rejected',
        1,
        actor('verifier'),
        'إحداثيات غير دقيقة',
      );

      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'rejected',
          entity: 'landmarks',
          after: expect.objectContaining({
            rejectionReason: 'إحداثيات غير دقيقة',
          }),
        }),
        expect.anything(),
      );
    });
  });

  describe('remove', () => {
    it('is restricted to admins', async () => {
      const { service, landmarks } = setup();

      await expect(
        service.remove(landmarkId, 1, actor('verifier')),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(landmarks.softDelete).not.toHaveBeenCalled();
    });

    it('soft deletes and audits the removal', async () => {
      const { service, landmarks, audit } = setup();
      landmarks.findByIdForUpdate.mockResolvedValue(landmark({ version: 2 }));
      landmarks.softDelete.mockResolvedValue(true);

      await service.remove(landmarkId, 2, actor('admin'));

      expect(landmarks.softDelete).toHaveBeenCalledWith(
        landmarkId,
        2,
        expect.anything(),
      );
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'delete',
          entity: 'landmarks',
          after: null,
        }),
        expect.anything(),
      );
    });
  });
});
