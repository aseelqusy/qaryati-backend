import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, AxiosError } from 'axios';
import axiosRetry from 'axios-retry';

import type { GeocodingProvider } from '../interfaces/geocoding-provider.interface';
import type { GeoResult } from '../models/geo-result.model';
interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
  type?: string;
  category?: string;
  class?: string;
}


@Injectable()
export class NominatimProvider implements GeocodingProvider {
  private readonly logger = new Logger(NominatimProvider.name);

  private readonly http: AxiosInstance;

  private requestQueue: Promise<void> = Promise.resolve();
  private lastRequestCompletedAt = 0;

  private readonly minRequestInterval = 1000;

  constructor(private readonly configService: ConfigService) {
    const userAgent =
      this.configService.get<string>('NOMINATIM_USER_AGENT') ||
      'Qaryati-Geocoding/1.0';

    this.http = axios.create({
      baseURL: 'https://nominatim.openstreetmap.org',
      timeout: 5000,
      headers: {
        'User-Agent': userAgent,
        Accept: 'application/json',
      },
    });

    axiosRetry(this.http, {
      retries: 2,

     retryCondition: (error) => {
  const status = error.response?.status;

  const isTimeout =
    error.code === 'ECONNABORTED' ||
    error.code === 'ETIMEDOUT';

  return (
    isTimeout ||
    axiosRetry.isNetworkOrIdempotentRequestError(error) ||
    status === 429
  );
},

      retryDelay: (retryCount, error) => {
        const exponentialDelay = 1000 * 2 ** (retryCount - 1);

        const retryAfter = this.getRetryAfter(error);

        return Math.max(exponentialDelay, retryAfter);
      },

      shouldResetTimeout: true,

      onRetry: (retryCount, error) => {
        this.logger.warn(
          `Nominatim request retry ${retryCount}: ${error.message}`,
        );
      },
    });
  }

  async geocode(query: string): Promise<GeoResult | null> {
    return this.withRateLimit(async () => {
      const response = await this.http.get<NominatimResult[]>('/search', {
         params: {
            q: query,
            format: 'jsonv2',
            limit: 1,
            countrycodes: 'ps',
        },
      });

      const result = response.data[0];

      if (!result) {
        return null;
      }

      const latitude = Number(result.lat);
      const longitude = Number(result.lon);

      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
      ) {
        throw new Error('Nominatim returned invalid coordinates');
      }

      
    return {
    latitude,
    longitude,
    displayName: result.display_name,
    attribution: '© OpenStreetMap contributors',
    type: result.type ?? null,
    category: result.category ?? result.class ?? null,
    };

    });
  }
  
  private async withRateLimit<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    let release!: () => void;

    const previousRequest = this.requestQueue;

    this.requestQueue = new Promise<void>((resolve) => {
      release = resolve;
    });

    await previousRequest;

    try {
      const elapsed = Date.now() - this.lastRequestCompletedAt;

      const waitTime = Math.max(
        0,
        this.minRequestInterval - elapsed,
      );

      if (waitTime > 0) {
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }

      return await operation();
    } finally {
      this.lastRequestCompletedAt = Date.now();
      release();
    }
  }

  private getRetryAfter(error: AxiosError): number {
    const retryAfter = error.response?.headers?.['retry-after'];

    if (!retryAfter) {
      return 0;
    }

    const seconds = Number(retryAfter);

    if (Number.isFinite(seconds)) {
      return Math.max(0, seconds * 1000);
    }

    const retryDate = Date.parse(String(retryAfter));

    if (!Number.isNaN(retryDate)) {
      return Math.max(0, retryDate - Date.now());
    }

    return 0;
  }
}