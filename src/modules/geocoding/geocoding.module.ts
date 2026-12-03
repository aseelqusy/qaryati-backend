import { Module } from '@nestjs/common';

import { VillagesModule } from '../villages/villages.module';

import { GeocodingController } from './controllers/geocoding.controller';
import { GeocodingService } from './services/geocoding.service';
import { NominatimProvider } from './providers/nominatim.provider';

import { GEOCODING_PROVIDER } from './interfaces/geocoding-provider.interface';

@Module({
  imports: [VillagesModule],

  controllers: [GeocodingController],

  providers: [
    GeocodingService,
    NominatimProvider,
    {
      provide: GEOCODING_PROVIDER,
      useExisting: NominatimProvider,
    },
  ],

  exports: [GeocodingService],
})
export class GeocodingModule {}
