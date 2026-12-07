import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  NotFoundException,
} from '@nestjs/common';

import { RedisCacheService } from '../../../common/cache/redis-cache.service';

import { GEOCODING_PROVIDER } from '../interfaces/geocoding-provider.interface';
import type { GeocodingProvider } from '../interfaces/geocoding-provider.interface';
import type { GeoResult } from '../models/geo-result.model';
import type { Point } from 'geojson';

import type { CurrentUserPayload } from '../../../common/decorators/current-user.decorator';

import { VillagesService } from '../../villages/villages.service';
import { GeocodingResponseDto } from '../dto/geocoding-response.dto';

interface GeocodingCacheEntry {
  found: boolean;
  result: GeoResult | null;
}

@Injectable()
export class GeocodingService {
  private readonly logger = new Logger(GeocodingService.name);

  private readonly CACHE_PREFIX = 'geocoding:v1:';

  private readonly SUCCESS_CACHE_TTL = 86400;
  private readonly EMPTY_CACHE_TTL = 300;

  constructor(
    @Inject(GEOCODING_PROVIDER)
    private readonly geocodingProvider: GeocodingProvider,

    private readonly cacheService: RedisCacheService,

    private readonly villagesService: VillagesService,
  ) {}

  // Search for coordinates using Redis cache
  async geocode(query: string): Promise<GeoResult | null> {
    const normalizedQuery = query.trim().toLowerCase();

    const cacheKey = this.getCacheKey(normalizedQuery);

    const cached =
      await this.cacheService.get<GeocodingCacheEntry>(cacheKey);

    // Cache HIT
    if (cached !== null) {
      this.logger.debug(
        `Geocoding cache hit: ${normalizedQuery}`,
      );

      this.logger.debug(`Cached found: ${cached.found}`);

      this.logger.debug(
        `Cached result: ${JSON.stringify(cached.result)}`,
      );

      if (!cached.result) {
        return null;
      }

      return {
        ...cached.result,
        type: cached.result.type ?? null,
        category: cached.result.category ?? null,
      };
    }

    // Cache MISS
    this.logger.debug(
      `Geocoding cache miss: ${normalizedQuery}`,
    );

    try {
      const result =
        await this.geocodingProvider.geocode(normalizedQuery);

      this.logger.debug(
        `Nominatim result: ${JSON.stringify(result)}`,
      );

      if (result) {
        const cacheEntry: GeocodingCacheEntry = {
          found: true,
          result,
        };

        await this.cacheService.set(
          cacheKey,
          cacheEntry,
          this.SUCCESS_CACHE_TTL,
        );

        return result;
      }

      const emptyEntry: GeocodingCacheEntry = {
        found: false,
        result: null,
      };

      await this.cacheService.set(
        cacheKey,
        emptyEntry,
        this.EMPTY_CACHE_TTL,
      );

      return null;
    } catch (error) {
      this.logger.error(
        `Geocoding provider failed for "${normalizedQuery}": ${
          error instanceof Error
            ? error.message
            : String(error)
        }`,
      );

      throw new ServiceUnavailableException(
        'Geocoding service is temporarily unavailable',
      );
    }
  }

  private getCacheKey(query: string): string {
    return `${this.CACHE_PREFIX}${encodeURIComponent(query)}`;
  }

  // Search and save village coordinates if location is empty
  async geocodeVillage(
    villageId: string,
    actor: CurrentUserPayload,
  ): Promise<GeocodingResponseDto> {
    const village = await this.villagesService.findById(villageId);

    this.logger.debug(`Village ID: ${villageId}`);
    this.logger.debug(`Village Arabic name: ${village.nameAr}`);
    this.logger.debug(`Village English name: ${village.nameEn}`);

    const query = village.nameEn;
    
    this.logger.debug(`Geocoding query: ${query}`);

    // Return existing location without overwriting it
    if (village.location) {
      this.logger.debug(
        `Village already has coordinates: ${villageId}`,
      );

      return {
        query,
        latitude: village.location.coordinates[1],
        longitude: village.location.coordinates[0],
        displayName: village.nameEn,
        type: null,
        category: null,
        attribution: 'Existing village coordinates',
      };
    }

    // Get coordinates from cache or Nominatim
   
    // Get coordinates from cache or Nominatim (English name first, Arabic as fallback)
let result = await this.geocode(query);

if (!result && village.nameAr) {
  this.logger.debug(
    `No result for "${query}", retrying with Arabic name`,
  );
  result = await this.geocode(village.nameAr);
}

if (!result) {
  this.logger.warn(
    `No geocoding result found for village: ${village.nameEn}`,
  );
  throw new NotFoundException('Location not found');
}

    // Convert coordinates to GeoJSON Point
    const location: Point = {
      type: 'Point',
      coordinates: [
        result.longitude,
        result.latitude,
      ],
    };

    // Save location only if it is empty
    const updatedVillage =
      await this.villagesService.saveGeocodedLocationIfEmpty(
        villageId,
        location,
        actor,
      );

    const savedLocation = updatedVillage.location;

    if (!savedLocation) {
      throw new ServiceUnavailableException(
        'Village location could not be saved',
      );
    }

    this.logger.log(
      `Village location saved successfully: ${villageId}`,
    );

    return {
      query,
      latitude: savedLocation.coordinates[1],
      longitude: savedLocation.coordinates[0],
      displayName: result.displayName,
      type: result.type,
      category: result.category,
      attribution: result.attribution,
    };
  }
}
