import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageEntity } from './entities/village.entity';
import { normalizeArabicText } from '../../common/utils/arabic-normalizer.util';
import { CreateVillageDto } from './dto/create-village.dto';
import type { Point } from 'geojson';

@Injectable()
export class VillagesService {
  constructor(
    @InjectRepository(VillageEntity)
    private readonly villageRepository: Repository<VillageEntity>,
  ) {}

  // Create a new village with PostGIS location point
  async create(createVillageDto: CreateVillageDto) {
    const { latitude, longitude, ...rest } = createVillageDto;

    const location: Point = {
      type: 'Point',
      coordinates: [longitude, latitude], // GeoJSON order MUST be [longitude, latitude]
    };

    const village = this.villageRepository.create({
      ...rest,
      normalizedName: normalizeArabicText(createVillageDto.nameAr),
      location,
    });

    return this.villageRepository.save(village);
  }

  // Find nearby villages using PostGIS ST_DWithin
  async findNearbyVillages(lat: number, lng: number, radiusKm: number) {
    const radiusMeters = radiusKm * 1000;

    return this.villageRepository
      .createQueryBuilder('village')
      .where(
        `ST_DWithin(
          village.location,
          ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography,
          :radiusMeters
        )`,
        { lng, lat, radiusMeters },
      )
      .addSelect(
        `ST_Distance(
          village.location,
          ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography
        ) / 1000`,
        'distance_km',
      )
      .orderBy('distance_km', 'ASC')
      .getRawAndEntities();
  }

  // Search by Arabic name using pg_trgm similarity
  async searchVillagesByName(query: string) {
    const normalizedQuery = normalizeArabicText(query);

    return this.villageRepository
      .createQueryBuilder('village')
      .where('village.normalized_name % :query', { query: normalizedQuery })
      .orderBy('similarity(village.normalized_name, :query)', 'DESC')
      .getMany();
  }
}