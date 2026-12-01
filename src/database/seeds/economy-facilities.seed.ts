import { DataSource } from 'typeorm';
import { VillageEntity } from '../../modules/villages/entities/village.entity';
// عدّلي المسار حسب مسار الكيانات الفعلي في موديول economy
import { EconomicActivityEntity } from '../../modules/economy/entities/economic-activity.entity';
import { FacilityEntity } from '../../modules/economy/entities/facility.entity';

interface SeedEconomyAndFacilitiesOptions {
  activitiesPerVillage?: number;
  facilitiesPerVillage?: number;
  skipIfExists?: boolean;
}

const SAMPLE_ACTIVITIES = [
  { name: 'زراعة الزيتون والحبوب', type: 'crop' },
  { name: 'الحرف اليدوية والصناعات التقليدية', type: 'craft' },
  { name: 'الصناعات الغذائية والتحويلية', type: 'industry' },
] as const;

const SAMPLE_FACILITIES = [
  { name: 'مدرسة القرية الأساسية', type: 'school' },
  { name: 'عيادة القرية الصحية', type: 'clinic' },
  { name: 'مكتبة القرية العامة', type: 'library' },
  { name: 'حديقة القرية', type: 'park' },
  { name: 'ملعب القرية الرياضي', type: 'sports' },
  { name: 'المركز المجتمعي والثقافي', type: 'community_center' },
] as const;

export async function seedEconomyAndFacilitiesForVillages(
  dataSource: DataSource,
  villages: Pick<VillageEntity, 'id' | 'nameAr'>[],
  options: SeedEconomyAndFacilitiesOptions = {},
): Promise<void> {
  if (!villages.length) return;

  const activitiesPerVillage = options.activitiesPerVillage ?? 2;
  const facilitiesPerVillage = options.facilitiesPerVillage ?? 2;
  const skipIfExists = options.skipIfExists ?? true;

  const activityRepo = dataSource.getRepository(EconomicActivityEntity);
  const facilityRepo = dataSource.getRepository(FacilityEntity);

  const villagesWithActivities = new Set<string>();
  const villagesWithFacilities = new Set<string>();

  if (skipIfExists) {
    const existingActRows = await activityRepo
      .createQueryBuilder('act')
      .select('DISTINCT act.villageId', 'villageId')
      .getRawMany<{ villageId: string }>();
    for (const row of existingActRows) {
      if (row.villageId) villagesWithActivities.add(row.villageId);
    }

    const existingFacRows = await facilityRepo
      .createQueryBuilder('fac')
      .select('DISTINCT fac.villageId', 'villageId')
      .getRawMany<{ villageId: string }>();
    for (const row of existingFacRows) {
      if (row.villageId) villagesWithFacilities.add(row.villageId);
    }
  }

  const activitiesToInsert: Partial<EconomicActivityEntity>[] = [];
  const facilitiesToInsert: Partial<FacilityEntity>[] = [];

  for (let vIdx = 0; vIdx < villages.length; vIdx++) {
    const village = villages[vIdx];

    if (!skipIfExists || !villagesWithActivities.has(village.id)) {
      for (let a = 0; a < activitiesPerVillage; a++) {
        const tpl = SAMPLE_ACTIVITIES[(vIdx + a) % SAMPLE_ACTIVITIES.length];
        activitiesToInsert.push({
          villageId: village.id,
          name: `${tpl.name} - ${village.nameAr}`,
          type: tpl.type as any,
        } as any);
      }
    }

    if (!skipIfExists || !villagesWithFacilities.has(village.id)) {
      for (let f = 0; f < facilitiesPerVillage; f++) {
        const tpl = SAMPLE_FACILITIES[(vIdx + f) % SAMPLE_FACILITIES.length];
        facilitiesToInsert.push({
          villageId: village.id,
          name: `${tpl.name} (${village.nameAr})`,
          type: tpl.type as any,
        } as any);
      }
    }
  }

  const batchSize = 200;

  for (let i = 0; i < activitiesToInsert.length; i += batchSize) {
    await activityRepo
      .createQueryBuilder()
      .insert()
      .into(EconomicActivityEntity)
      .values(activitiesToInsert.slice(i, i + batchSize) as any)
      .execute();
  }

  for (let i = 0; i < facilitiesToInsert.length; i += batchSize) {
    await facilityRepo
      .createQueryBuilder()
      .insert()
      .into(FacilityEntity)
      .values(facilitiesToInsert.slice(i, i + batchSize) as any)
      .execute();
  }

  console.log(
    `Seeded ${activitiesToInsert.length} economic activities and ${facilitiesToInsert.length} facilities across ${villages.length} villages.`,
  );
}