import { AppDataSource } from '../data-source';
import { GovernorateEntity } from '../../modules/villages/entities/governorate.entity';
import { MunicipalityEntity } from '../../modules/villages/entities/municipality.entity';
import { VillageEntity } from '../../modules/villages/entities/village.entity';
import { normalizeArabicText } from '../../common/utils/arabic-normalizer.util';

const ARABIC_PREFIXES = ['خربة', 'دير', 'كفر', 'بيت', 'عين', 'تل', 'وادي', 'جبل', 'بئر', 'مزرعة'];
const ARABIC_ROOTS = ['الزيتون', 'اللوز', 'العين', 'الشرقية', 'الغربية', 'الفوقا', 'التحتا', 'الجديدة', 'القديمة', 'المنطار'];

async function seedBulkVillages(totalCount = 5000) {
  await AppDataSource.initialize();

  const govRepo = AppDataSource.getRepository(GovernorateEntity);
  const munRepo = AppDataSource.getRepository(MunicipalityEntity);
  const villageRepo = AppDataSource.getRepository(VillageEntity);

  const governorates = await govRepo.find();
  const municipalities = await munRepo.find();

  if (!governorates.length) {
    throw new Error('No governorates found. Run "npm run seed" first.');
  }

  const batchSize = 500;
  let inserted = 0;

  for (let offset = 0; offset < totalCount; offset += batchSize) {
    const chunk: Partial<VillageEntity>[] = [];

    for (let i = offset; i < Math.min(offset + batchSize, totalCount); i++) {
      const gov = governorates[i % governorates.length];
      const govMuns = municipalities.filter((m) => m.governorateId === gov.id);
      const mun = govMuns.length ? govMuns[i % govMuns.length] : undefined;

      const prefix = ARABIC_PREFIXES[i % ARABIC_PREFIXES.length];
      const root = ARABIC_ROOTS[Math.floor(i / ARABIC_PREFIXES.length) % ARABIC_ROOTS.length];
      const nameAr = `${prefix} ${root} ${i + 1}`;
      const nameEn = `Synthetic Village ${i + 1}`;

      // Deterministic pseudo-random coordinates across West Bank / historic Palestine bounds
      const lat = 31.3 + ((i * 7919) % 12500) / 10000; // 31.30 to 32.55
      const lng = 34.9 + ((i * 6271) % 6500) / 10000;  // 34.90 to 35.55

      chunk.push({
        nameAr,
        nameEn,
        normalizedName: normalizeArabicText(nameAr),
        governorateId: gov.id,
        municipalityId: mun?.id,
        location: {
          type: 'Point',
          coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
        },
        elevationM: (i * 17) % 1000,
        areaKm2: Number((((i * 13) % 4500) / 100 + 1.5).toFixed(2)),
        historyOverview: `قرية مولدة لأغراض اختبار الأداء وقياس استعلامات البحث والموقع الجغرافي رقم ${i + 1}.`,
      });
    }

    await villageRepo
      .createQueryBuilder()
      .insert()
      .into(VillageEntity)
      .values(chunk as any)
      .execute();

    inserted += chunk.length;
    console.log(`Inserted ${inserted}/${totalCount} bulk villages...`);
  }

  console.log(`Bulk seed complete: ${inserted} synthetic villages inserted.`);
  await AppDataSource.destroy();
}

seedBulkVillages(5000).catch((err) => {
  console.error('Error seeding bulk villages:', err);
  process.exit(1);
});