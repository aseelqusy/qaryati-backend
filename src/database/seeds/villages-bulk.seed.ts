import { AppDataSource } from '../data-source';
import { GovernorateEntity } from '../../modules/villages/entities/governorate.entity';
import { MunicipalityEntity } from '../../modules/villages/entities/municipality.entity';
import { VillageEntity } from '../../modules/villages/entities/village.entity';
import { normalizeArabicText } from '../../common/utils/arabic-normalizer.util';

const BATCH_SIZE = 500;
const DEFAULT_COUNT = 5000;
const PALESTINE_BOUNDS = {
  minLongitude: 34.2,
  maxLongitude: 35.6,
  minLatitude: 31.2,
  maxLatitude: 32.6,
};

async function seedBulkVillages(): Promise<void> {
  try {
    await AppDataSource.initialize();

    const count = Number(process.env.BULK_COUNT ?? DEFAULT_COUNT);
    if (!Number.isInteger(count) || count < 0) {
      throw new Error('BULK_COUNT must be a non-negative integer.');
    }

    const governorates = await AppDataSource.getRepository(
      GovernorateEntity,
    ).find({ order: { nameEn: 'ASC' } });

    if (governorates.length === 0) {
      throw new Error('No governorates exist. Run npm run seed first.');
    }

    const municipalities = await AppDataSource.getRepository(
      MunicipalityEntity,
    ).find({ order: { nameEn: 'ASC' } });
    const municipalitiesByGovernorate = new Map<string, MunicipalityEntity[]>();

    for (const municipality of municipalities) {
      const current = municipalitiesByGovernorate.get(
        municipality.governorateId,
      );
      if (current) {
        current.push(municipality);
      } else {
        municipalitiesByGovernorate.set(municipality.governorateId, [
          municipality,
        ]);
      }
    }

    const villageRepository = AppDataSource.getRepository(VillageEntity);
    const existingVillages = await villageRepository.find({
      select: { nameEn: true },
      withDeleted: true,
    });
    const existingNames = new Set(
      existingVillages.map((village) => village.nameEn),
    );
    const pendingVillages: VillageEntity[] = [];

    for (let index = 1; index <= count; index++) {
      const nameEn = `Synthetic Village ${index}`;
      if (existingNames.has(nameEn)) {
        continue;
      }

      const governorate = governorates[(index - 1) % governorates.length];
      const governorateMunicipalities =
        municipalitiesByGovernorate.get(governorate.id) ?? [];
      const municipality =
        governorateMunicipalities.length > 0
          ? governorateMunicipalities[
              Math.floor(Math.random() * governorateMunicipalities.length)
            ]
          : undefined;
      const nameAr = `قرية تجريبية ${index}`;
      const longitude =
        PALESTINE_BOUNDS.minLongitude +
        Math.random() *
          (PALESTINE_BOUNDS.maxLongitude -
            PALESTINE_BOUNDS.minLongitude);
      const latitude =
        PALESTINE_BOUNDS.minLatitude +
        Math.random() *
          (PALESTINE_BOUNDS.maxLatitude -
            PALESTINE_BOUNDS.minLatitude);

      pendingVillages.push(
        villageRepository.create({
          nameAr,
          nameEn,
          normalizedName: normalizeArabicText(nameAr),
          governorateId: governorate.id,
          municipalityId: municipality?.id,
          location: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
        }),
      );
    }

    for (let offset = 0; offset < pendingVillages.length; offset += BATCH_SIZE) {
      await villageRepository.save(
        pendingVillages.slice(offset, offset + BATCH_SIZE),
      );
    }

    console.log(
      `Bulk village seed completed: created ${pendingVillages.length} of ${count} requested villages.`,
    );
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

seedBulkVillages().catch((error: unknown) => {
  console.error('Bulk village seed failed:', error);
  process.exitCode = 1;
});
