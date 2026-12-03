
import {
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { GeocodingService } from './geocoding.service';
import type { GeocodingProvider } from '../interfaces/geocoding-provider.interface';
import type { GeoResult } from '../models/geo-result.model';

import { RedisCacheService } from '../../../common/cache/redis-cache.service';
import { VillagesService } from '../../villages/villages.service';
import { AxiosError } from 'axios';
describe('GeocodingService', () => {
  let service: GeocodingService;

  const provider = {
    geocode: jest.fn(),
  };

  const cache = {
    get: jest.fn(),
    set: jest.fn(),
  };

  const villagesService = {
    findById: jest.fn(),
    saveGeocodedLocationIfEmpty: jest.fn(),
  };

  const geoResult: GeoResult = {
    latitude: 32.21152,
    longitude: 35.17176,
    displayName: 'Jit, Qalqilya, Palestine',
    attribution: '© OpenStreetMap contributors',
    type: 'village',
    category: 'place',
  };

  const actor = {
    sub: 'user-1',
    role: 'editor',
  } as any;

  const village = {
    id: 'village-1',
    nameAr: 'جت',
    nameEn: 'Jit',
    location: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    cache.get.mockResolvedValue(null);
    cache.set.mockResolvedValue(undefined);
  });

  beforeEach(() => {
    service = new GeocodingService(
      provider as unknown as GeocodingProvider,
      cache as unknown as RedisCacheService,
      villagesService as unknown as VillagesService,
    );
  });

  describe('geocode()', () => {
    it('returns cached result without calling the provider', async () => {
      cache.get.mockResolvedValue({
        found: true,
        result: geoResult,
      });

      const result = await service.geocode('Jit');

      expect(result).toEqual(geoResult);
      expect(provider.geocode).not.toHaveBeenCalled();
    });

    it('returns null when a negative cache entry exists', async () => {
      cache.get.mockResolvedValue({
        found: false,
        result: null,
      });

      const result = await service.geocode('Unknown');

      expect(result).toBeNull();
      expect(provider.geocode).not.toHaveBeenCalled();
    });

    it('calls provider and caches successful result on cache miss', async () => {
      provider.geocode.mockResolvedValue(geoResult);

      const result = await service.geocode('Jit');

      expect(provider.geocode).toHaveBeenCalledWith('jit');

      expect(cache.set).toHaveBeenCalledWith(
        'geocoding:v1:jit',
        {
          found: true,
          result: geoResult,
        },
        86400,
      );

      expect(result).toEqual(geoResult);
    });

    it('caches empty result for 5 minutes when location is not found', async () => {
      provider.geocode.mockResolvedValue(null);

      const result = await service.geocode('Unknown');

      expect(result).toBeNull();

      expect(cache.set).toHaveBeenCalledWith(
        'geocoding:v1:unknown',
        {
          found: false,
          result: null,
        },
        300,
      );
    });

    it('throws ServiceUnavailableException when provider fails', async () => {
      provider.geocode.mockRejectedValue(
        new Error('Network error'),
      );

      await expect(
        service.geocode('Jit'),
      ).rejects.toThrow(ServiceUnavailableException);
    });
  });

  describe('geocodeVillage()', () => {
    it('returns existing coordinates without calling provider', async () => {
      villagesService.findById.mockResolvedValue({
        ...village,
        location: {
          type: 'Point',
          coordinates: [35.17176, 32.21152],
        },
      });

      const result = await service.geocodeVillage(
        'village-1',
        actor,
      );

      expect(result.latitude).toBe(32.21152);
      expect(result.longitude).toBe(35.17176);

      expect(provider.geocode).not.toHaveBeenCalled();

      expect(
        villagesService.saveGeocodedLocationIfEmpty,
      ).not.toHaveBeenCalled();
    });

    it('geocodes and saves village coordinates successfully', async () => {
      villagesService.findById.mockResolvedValue(village);
      provider.geocode.mockResolvedValue(geoResult);

      const savedVillage = {
        ...village,
        location: {
          type: 'Point',
          coordinates: [35.17176, 32.21152],
        },
      };

      villagesService.saveGeocodedLocationIfEmpty.mockResolvedValue(
        savedVillage,
      );

      const result = await service.geocodeVillage(
        'village-1',
        actor,
      );

      expect(
        villagesService.saveGeocodedLocationIfEmpty,
      ).toHaveBeenCalledWith(
        'village-1',
        {
          type: 'Point',
          coordinates: [35.17176, 32.21152],
        },
        actor,
      );

      expect(result.latitude).toBe(32.21152);
      expect(result.longitude).toBe(35.17176);
      expect(result.displayName).toBe(geoResult.displayName);
    });

    it('tries Arabic name when English search fails', async () => {
      villagesService.findById.mockResolvedValue(village);

      provider.geocode
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(geoResult);

      villagesService.saveGeocodedLocationIfEmpty.mockResolvedValue({
        ...village,
        location: {
          type: 'Point',
          coordinates: [35.17176, 32.21152],
        },
      });

      const result = await service.geocodeVillage(
        'village-1',
        actor,
      );

      expect(provider.geocode).toHaveBeenNthCalledWith(
        1,
        'jit',
      );

      expect(provider.geocode).toHaveBeenNthCalledWith(
        2,
        'جت',
      );

      expect(result.latitude).toBe(32.21152);

      expect(
        villagesService.saveGeocodedLocationIfEmpty,
      ).toHaveBeenCalledTimes(1);
    });

    it('throws NotFoundException when both English and Arabic searches fail', async () => {
      villagesService.findById.mockResolvedValue(village);

      provider.geocode.mockResolvedValue(null);

      await expect(
        service.geocodeVillage('village-1', actor),
      ).rejects.toThrow(NotFoundException);

      expect(provider.geocode).toHaveBeenCalledTimes(2);

      expect(
        villagesService.saveGeocodedLocationIfEmpty,
      ).not.toHaveBeenCalled();
    });

    it('throws ServiceUnavailableException when saved location is missing', async () => {
      villagesService.findById.mockResolvedValue(village);
      provider.geocode.mockResolvedValue(geoResult);

      villagesService.saveGeocodedLocationIfEmpty.mockResolvedValue({
        ...village,
        location: null,
      });

      await expect(
        service.geocodeVillage('village-1', actor),
      ).rejects.toThrow(ServiceUnavailableException);
    });
  });
});
