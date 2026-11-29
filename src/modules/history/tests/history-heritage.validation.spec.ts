import { ValidationPipe } from '@nestjs/common';

import { ExpectedVersionDto } from '../../../common/dto/expected-version.dto';
import { CreateHistoricalEventDto } from '../dto/create-historical-event.dto';
import { RejectHistoricalEventDto } from '../dto/reject-historical-event.dto';
import { UpdateHistoricalEventDto } from '../dto/update-historical-event.dto';
import { UpdateHistoryOverviewDto } from '../dto/update-history-overview.dto';

import { CreateLandmarkDto } from '../../heritage/dto/create-landmark.dto';
import { CreateHeritageItemDto } from '../../heritage/dto/create-heritage-item.dto';
import { RejectLandmarkDto } from '../../heritage/dto/reject-landmark.dto';
import { UpdateLandmarkDto } from '../../heritage/dto/update-landmark.dto';
import { UpdateHeritageItemDto } from '../../heritage/dto/update-heritage-item.dto';

const pipe = new ValidationPipe({ transform: true });

const validate = <T>(metatype: new () => T, value: unknown) =>
  pipe.transform(value, { type: 'body', metatype }) as Promise<T>;

const uuid = 'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0';

describe('History and Heritage request validation', () => {
  describe('CreateHistoricalEventDto', () => {
    it('accepts a minimal valid payload', async () => {
      const dto = await validate(CreateHistoricalEventDto, {
        title: 'حدث',
        sourceId: uuid,
      });

      expect(dto.title).toBe('حدث');
    });

    it('accepts a null event year', async () => {
      await expect(
        validate(CreateHistoricalEventDto, {
          title: 'حدث',
          sourceId: uuid,
          eventYear: null,
        }),
      ).resolves.toBeInstanceOf(CreateHistoricalEventDto);
    });

    it.each([
      ['a missing title', { sourceId: uuid }],
      ['an empty title', { title: '', sourceId: uuid }],
      ['a blank title', { title: '   ', sourceId: uuid }],
      ['a non-uuid source', { title: 'حدث', sourceId: 'not-a-uuid' }],
      ['a fractional event year', { title: 'حدث', sourceId: uuid, eventYear: 1950.5 }],
      ['a string event year', { title: 'حدث', sourceId: uuid, eventYear: '1950' }],
    ])('rejects %s', async (_label, payload) => {
      await expect(
        validate(CreateHistoricalEventDto, payload),
      ).rejects.toBeInstanceOf(Error);
    });
  });

  describe('UpdateHistoricalEventDto', () => {
    it('requires expectedVersion', async () => {
      await expect(
        validate(UpdateHistoricalEventDto, { title: 'حدث' }),
      ).rejects.toBeInstanceOf(Error);
    });

    it('rejects a version below one', async () => {
      await expect(
        validate(UpdateHistoricalEventDto, { title: 'حدث', expectedVersion: 0 }),
      ).rejects.toBeInstanceOf(Error);
    });

    it('converts a numeric string version', async () => {
      const dto = await validate(UpdateHistoricalEventDto, {
        title: 'حدث',
        expectedVersion: '4',
      });

      expect(dto.expectedVersion).toBe(4);
    });
  });

  describe('UpdateHistoryOverviewDto', () => {
    it('accepts null to clear the overview', async () => {
      const dto = await validate(UpdateHistoryOverviewDto, {
        historyOverview: null,
        expectedVersion: 1,
      });

      expect(dto.historyOverview).toBeNull();
    });

    it('rejects an empty overview', async () => {
      await expect(
        validate(UpdateHistoryOverviewDto, {
          historyOverview: '',
          expectedVersion: 1,
        }),
      ).rejects.toBeInstanceOf(Error);
    });

    it('rejects a blank overview', async () => {
      await expect(
        validate(UpdateHistoryOverviewDto, {
          historyOverview: '   ',
          expectedVersion: 1,
        }),
      ).rejects.toBeInstanceOf(Error);
    });
  });

  describe('RejectHistoricalEventDto', () => {
    it('requires a reason and a version', async () => {
      await expect(
        validate(RejectHistoricalEventDto, { expectedVersion: 1 }),
      ).rejects.toBeInstanceOf(Error);

      await expect(
        validate(RejectHistoricalEventDto, { reason: 'ضعيف' }),
      ).rejects.toBeInstanceOf(Error);
    });

    it('rejects a blank reason', async () => {
      await expect(
        validate(RejectHistoricalEventDto, { reason: '   ', expectedVersion: 1 }),
      ).rejects.toBeInstanceOf(Error);
    });
  });

  describe('CreateLandmarkDto', () => {
    it('accepts nested coordinates', async () => {
      const dto = await validate(CreateLandmarkDto, {
        name: 'عين',
        category: 'spring',
        location: { longitude: 35.21, latitude: 31.77 },
      });

      expect(dto.location).toEqual({ longitude: 35.21, latitude: 31.77 });
    });

    it('accepts a null location', async () => {
      const dto = await validate(CreateLandmarkDto, {
        name: 'عين',
        category: 'spring',
        location: null,
      });

      expect(dto.location).toBeNull();
    });

    it.each([
      ['an out-of-range longitude', { longitude: 181, latitude: 31.77 }],
      ['an out-of-range latitude', { longitude: 35.21, latitude: 91 }],
      ['a missing latitude', { longitude: 35.21 }],
      ['a non-numeric longitude', { longitude: 'east', latitude: 31.77 }],
      ['string coordinates', { longitude: '35.21', latitude: '31.77' }],
    ])('rejects %s', async (_label, location) => {
      await expect(
        validate(CreateLandmarkDto, { name: 'عين', category: 'spring', location }),
      ).rejects.toBeInstanceOf(Error);
    });

    it('requires name and category', async () => {
      await expect(
        validate(CreateLandmarkDto, { name: 'عين' }),
      ).rejects.toBeInstanceOf(Error);
    });

    it.each([
      ['a blank name', { name: '   ', category: 'spring' }],
      ['a blank category', { name: 'عين', category: '   ' }],
    ])('rejects %s', async (_label, payload) => {
      await expect(
        validate(CreateLandmarkDto, payload),
      ).rejects.toBeInstanceOf(Error);
    });
  });

  describe('UpdateLandmarkDto', () => {
    it('requires expectedVersion', async () => {
      await expect(
        validate(UpdateLandmarkDto, { name: 'عين' }),
      ).rejects.toBeInstanceOf(Error);
    });

    it('allows clearing coordinates with null', async () => {
      const dto = await validate(UpdateLandmarkDto, {
        location: null,
        expectedVersion: 2,
      });

      expect(dto.location).toBeNull();
    });
  });

  describe('CreateHeritageItemDto', () => {
    it.each(['craft', 'food', 'practice'])('accepts type %s', async (type) => {
      await expect(
        validate(CreateHeritageItemDto, { type, name: 'عنصر' }),
      ).resolves.toBeInstanceOf(CreateHeritageItemDto);
    });

    it('rejects an unknown type', async () => {
      await expect(
        validate(CreateHeritageItemDto, { type: 'song', name: 'عنصر' }),
      ).rejects.toBeInstanceOf(Error);
    });

    it('rejects a blank name', async () => {
      await expect(
        validate(CreateHeritageItemDto, { type: 'craft', name: '   ' }),
      ).rejects.toBeInstanceOf(Error);
    });
  });

  describe('UpdateHeritageItemDto', () => {
    it('rejects an unknown type', async () => {
      await expect(
        validate(UpdateHeritageItemDto, { type: 'song', expectedVersion: 1 }),
      ).rejects.toBeInstanceOf(Error);
    });
  });

  describe('RejectLandmarkDto', () => {
    it('requires a reason and a version', async () => {
      await expect(
        validate(RejectLandmarkDto, { reason: 'خطأ' }),
      ).rejects.toBeInstanceOf(Error);
    });
  });

  describe('ExpectedVersionDto', () => {
    it.each([0, -1, 1.5])('rejects %p', async (value) => {
      await expect(
        validate(ExpectedVersionDto, { expectedVersion: value }),
      ).rejects.toBeInstanceOf(Error);
    });
  });
});
