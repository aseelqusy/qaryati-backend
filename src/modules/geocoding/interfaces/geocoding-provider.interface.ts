import type { GeoResult } from '../models/geo-result.model';

export const GEOCODING_PROVIDER = 'GEOCODING_PROVIDER';

export interface GeocodingProvider {
  geocode(query: string): Promise<GeoResult | null>;
}