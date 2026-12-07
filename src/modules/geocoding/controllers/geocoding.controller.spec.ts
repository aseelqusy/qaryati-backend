
import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';

import { GeocodingController } from './geocoding.controller';
import { GeocodingService } from '../services/geocoding.service';

describe('GeocodingController', () => {
  let controller: GeocodingController;

  const geocodingService = {
    geocode: jest.fn(),
    geocodeVillage: jest.fn(),
  };

  const response = {
    query: 'Jit',
    latitude: 32.21152,
    longitude: 35.17176,
    displayName: 'Jit, Qalqilya, Palestine',
    type: 'village',
    category: 'place',
    attribution: '© OpenStreetMap contributors',
  };

  const actor = {
    sub: 'user-1',
    role: 'editor',
  } as any;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      controllers: [GeocodingController],
      providers: [
        {
          provide: GeocodingService,
          useValue: geocodingService,
        },
      ],
    }).compile();

    controller = module.get(GeocodingController);
  });

  describe('search()', () => {
    it('returns location details successfully', async () => {
      geocodingService.geocode.mockResolvedValue({
        latitude: 32.21152,
        longitude: 35.17176,
        displayName: response.displayName,
        type: 'village',
        category: 'place',
        attribution: response.attribution,
      });

      const result = await controller.search({
        query: 'Jit',
      });

      expect(result).toEqual(response);

      expect(geocodingService.geocode).toHaveBeenCalledWith(
        'Jit',
      );
    });

    it('throws NotFoundException when location is not found', async () => {
      geocodingService.geocode.mockResolvedValue(null);

      await expect(
        controller.search({ query: 'Unknown' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('passes Arabic queries to the service', async () => {
      geocodingService.geocode.mockResolvedValue({
        latitude: 32.21152,
        longitude: 35.17176,
        displayName: 'جت، قلقيلية، فلسطين',
        type: 'village',
        category: 'place',
        attribution: response.attribution,
      });

      await controller.search({ query: 'جت' });

      expect(geocodingService.geocode).toHaveBeenCalledWith(
        'جت',
      );
    });
  });

  describe('geocodeVillage()', () => {
    it('delegates village geocoding to the service', async () => {
      geocodingService.geocodeVillage.mockResolvedValue(response);

      const result = await controller.geocodeVillage(
        'village-1',
        actor,
      );

      expect(result).toEqual(response);

      expect(
        geocodingService.geocodeVillage,
      ).toHaveBeenCalledWith('village-1', actor);
    });

    it('propagates errors from the service', async () => {
      geocodingService.geocodeVillage.mockRejectedValue(
        new NotFoundException('Location not found'),
      );

      await expect(
        controller.geocodeVillage('village-1', actor),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
