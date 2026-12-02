import { AppDataSource } from '../data-source';
import { GovernorateEntity } from '../../modules/villages/entities/governorate.entity';
import { MunicipalityEntity } from '../../modules/villages/entities/municipality.entity';
import { VillageEntity } from '../../modules/villages/entities/village.entity';
import { seedEconomyAndFacilitiesForVillages } from './economy-facilities.seed';
import {
  VillageNameEntity,
  VillageNameType,
} from '../../modules/villages/entities/village-name.entity';
import {
  VillageRelationEntity,
  VillageRelationType,
} from '../../modules/villages/entities/village-relation.entity';
import { normalizeArabicText } from '../../common/utils/arabic-normalizer.util';

interface RealVillageSeed {
  nameAr: string;
  nameEn: string;
  govEn: string;
  munEn: string;
  lat: number;
  lng: number;
  elevationM: number;
  areaKm2: number;
  historyOverview: string;
  altNames?: { name: string; type: VillageNameType; language: string; notes?: string }[];
}

const GOVERNORATES = [
  { nameAr: 'القدس', nameEn: 'Jerusalem' },
  { nameAr: 'رام الله والبيرة', nameEn: 'Ramallah and Al-Bireh' },
  { nameAr: 'نابلس', nameEn: 'Nablus' },
  { nameAr: 'الخليل', nameEn: 'Hebron' },
  { nameAr: 'بيت لحم', nameEn: 'Bethlehem' },
  { nameAr: 'جنين', nameEn: 'Jenin' },
  { nameAr: 'طولكرم', nameEn: 'Tulkarm' },
  { nameAr: 'قلقيلية', nameEn: 'Qalqilya' },
  { nameAr: 'سلفيت', nameEn: 'Salfit' },
  { nameAr: 'أريحا والأغوار', nameEn: 'Jericho and the Jordan Valley' },
];

const MUNICIPALITIES = [
  { govEn: 'Jerusalem', nameAr: 'بلدية الرام', nameEn: 'Al-Ram Municipality' },
  { govEn: 'Jerusalem', nameAr: 'بلدية أبوديس', nameEn: 'Abu Dis Municipality' },
  { govEn: 'Ramallah and Al-Bireh', nameAr: 'بلدية بيرزيت', nameEn: 'Birzeit Municipality' },
  { govEn: 'Ramallah and Al-Bireh', nameAr: 'بلدية بيتونيا', nameEn: 'Beitunia Municipality' },
  { govEn: 'Nablus', nameAr: 'بلدية سبسطية', nameEn: 'Sebastia Municipality' },
  { govEn: 'Nablus', nameAr: 'بلدية بيتا', nameEn: 'Beita Municipality' },
  { govEn: 'Hebron', nameAr: 'بلدية حلحول', nameEn: 'Halhul Municipality' },
  { govEn: 'Hebron', nameAr: 'بلدية دورا', nameEn: 'Dura Municipality' },
  { govEn: 'Bethlehem', nameAr: 'بلدية بيت جالا', nameEn: 'Beit Jala Municipality' },
  { govEn: 'Jenin', nameAr: 'بلدية يعبد', nameEn: 'Yaabad Municipality' },
  { govEn: 'Tulkarm', nameAr: 'بلدية عنبتا', nameEn: 'Anabta Municipality' },
  { govEn: 'Qalqilya', nameAr: 'بلدية عزون', nameEn: 'Azzun Municipality' },
  { govEn: 'Salfit', nameAr: 'بلدية بديا', nameEn: 'Biddya Municipality' },
  { govEn: 'Jericho and the Jordan Valley', nameAr: 'بلدية العوجا', nameEn: 'Al-Auja Municipality' },
];

const REAL_VILLAGES: RealVillageSeed[] = [
  {
    nameAr: 'لفتا',
    nameEn: 'Lifta',
    govEn: 'Jerusalem',
    munEn: 'Al-Ram Municipality',
    lat: 31.795,
    lng: 35.1967,
    elevationM: 650,
    areaKm2: 8.74,
    historyOverview: 'قرية فلسطينية تاريخية تقع على المدخل الغربي لمدينة القدس، تشتهر بعين الماء والعمارة الحجرية التقليدية.',
    altNames: [{ name: 'مي نفتوح', type: VillageNameType.HISTORICAL, language: 'ar', notes: 'الاسم الكنعاني القديم' }],
  },
  {
    nameAr: 'عين كارم',
    nameEn: 'Ein Karem',
    govEn: 'Jerusalem',
    munEn: 'Al-Ram Municipality',
    lat: 31.7681,
    lng: 35.1636,
    elevationM: 620,
    areaKm2: 15.03,
    historyOverview: 'قرية تقع جنوب غرب القدس، ذات إرث ديني وتاريخي عريق وينابيع مياه دائمة الجريان.',
    altNames: [{ name: 'Ain Karim', type: VillageNameType.TRANSLITERATION, language: 'en' }],
  },
  {
    nameAr: 'دير ياسين',
    nameEn: 'Deir Yassin',
    govEn: 'Jerusalem',
    munEn: 'Al-Ram Municipality',
    lat: 31.7864,
    lng: 35.1783,
    elevationM: 760,
    areaKm2: 2.86,
    historyOverview: 'قرية فلسطينية تقع غرب مدينة القدس على تلة مرتفعة تشرف على السهل الساحلي.',
  },
  {
    nameAr: 'سلوان',
    nameEn: 'Silwan',
    govEn: 'Jerusalem',
    munEn: 'Abu Dis Municipality',
    lat: 31.7711,
    lng: 35.2364,
    elevationM: 640,
    areaKm2: 5.42,
    historyOverview: 'بلدة تاريخية ملاصقة للأسوار الجنوبية للبلدة القديمة في القدس، وتضم عين سلوان التاريخية.',
  },
  {
    nameAr: 'أبو ديس',
    nameEn: 'Abu Dis',
    govEn: 'Jerusalem',
    munEn: 'Abu Dis Municipality',
    lat: 31.7636,
    lng: 35.2661,
    elevationM: 630,
    areaKm2: 27.89,
    historyOverview: 'بلدة فلسطينية تقع شرق مدينة القدس وتعد مركزاً تعليمياً وثقافياً مهماً.',
  },
  {
    nameAr: 'العيزرية',
    nameEn: 'Al-Eizariya',
    govEn: 'Jerusalem',
    munEn: 'Abu Dis Municipality',
    lat: 31.7717,
    lng: 35.2614,
    elevationM: 660,
    areaKm2: 11.18,
    historyOverview: 'بلدة تقع على السفح الشرقي لجبل الزيتون شرق القدس، وتعرف تاريخياً باسم بيت عنيا.',
    altNames: [{ name: 'بيت عنيا', type: VillageNameType.HISTORICAL, language: 'ar' }],
  },
  {
    nameAr: 'بيرزيت',
    nameEn: 'Birzeit',
    govEn: 'Ramallah and Al-Bireh',
    munEn: 'Birzeit Municipality',
    lat: 31.9708,
    lng: 35.1972,
    elevationM: 770,
    areaKm2: 14.12,
    historyOverview: 'بلدة تقع شمال رام الله، تشتهر بتاريخها الزراعي العريق ومؤسساتها الأكاديمية.',
    altNames: [{ name: 'Bir Zeit', type: VillageNameType.TRANSLITERATION, language: 'en' }],
  },
  {
    nameAr: 'جفنا',
    nameEn: 'Jifna',
    govEn: 'Ramallah and Al-Bireh',
    munEn: 'Birzeit Municipality',
    lat: 31.9614,
    lng: 35.2131,
    elevationM: 680,
    areaKm2: 6.02,
    historyOverview: 'قرية تاريخية تقع شمال رام الله في وادٍ خصيب تشتهر ببساتين المشمش والينابيع.',
  },
  {
    nameAr: 'الطيبة',
    nameEn: 'Taybeh',
    govEn: 'Ramallah and Al-Bireh',
    munEn: 'Birzeit Municipality',
    lat: 31.9542,
    lng: 35.3006,
    elevationM: 850,
    areaKm2: 20.23,
    historyOverview: 'قرية تقع شمال شرق رام الله على تلة مرتفعة تطل على غور الأردن، عُرفت قديماً باسم عفرة.',
    altNames: [{ name: 'عفرة', type: VillageNameType.HISTORICAL, language: 'ar' }],
  },
  {
    nameAr: 'نعلين',
    nameEn: 'Nilin',
    govEn: 'Ramallah and Al-Bireh',
    munEn: 'Beitunia Municipality',
    lat: 31.9467,
    lng: 35.0219,
    elevationM: 260,
    areaKm2: 15.87,
    historyOverview: 'بلدة تقع غرب رام الله وتشتهر بزراعة الزيتون واللوزيات.',
  },
  {
    nameAr: 'بلعين',
    nameEn: 'Bilin',
    govEn: 'Ramallah and Al-Bireh',
    munEn: 'Beitunia Municipality',
    lat: 31.9297,
    lng: 35.0725,
    elevationM: 340,
    areaKm2: 3.98,
    historyOverview: 'قرية فلسطينية تقع غرب مدينة رام الله وتعتمد بشكل أساسي على الزراعة.',
  },
  {
    nameAr: 'سلواد',
    nameEn: 'Silwad',
    govEn: 'Ramallah and Al-Bireh',
    munEn: 'Birzeit Municipality',
    lat: 31.9767,
    lng: 35.2636,
    elevationM: 880,
    areaKm2: 18.88,
    historyOverview: 'بلدة جبلية تقع شمال شرق رام الله، تشتهر بزراعة التين والعنب والزيتون.',
  },
  {
    nameAr: 'سبسطية',
    nameEn: 'Sebastia',
    govEn: 'Nablus',
    munEn: 'Sebastia Municipality',
    lat: 32.2764,
    lng: 35.1953,
    elevationM: 460,
    areaKm2: 14.95,
    historyOverview: 'قرية أثرية تقع شمال غرب نابلس، تضم طبقات حضارية كنعانية ورومانية وبيزنطية وإسلامية.',
    altNames: [{ name: 'السمارية', type: VillageNameType.HISTORICAL, language: 'ar' }],
  },
  {
    nameAr: 'بيتا',
    nameEn: 'Beita',
    govEn: 'Nablus',
    munEn: 'Beita Municipality',
    lat: 32.1419,
    lng: 35.2869,
    elevationM: 540,
    areaKm2: 17.62,
    historyOverview: 'بلدة تقع جنوب شرق نابلس، تشتهر بجبل العرمة الأثري وسوقها المركزي.',
  },
  {
    nameAr: 'حوارة',
    nameEn: 'Huwwara',
    govEn: 'Nablus',
    munEn: 'Beita Municipality',
    lat: 32.1525,
    lng: 35.2572,
    elevationM: 495,
    areaKm2: 8.52,
    historyOverview: 'بلدة تقع على الطريق الرئيسي جنوب مدينة نابلس عند سفوح جبل جرزيم.',
  },
  {
    nameAr: 'عورتا',
    nameEn: 'Awarta',
    govEn: 'Nablus',
    munEn: 'Beita Municipality',
    lat: 32.1631,
    lng: 35.2831,
    elevationM: 550,
    areaKm2: 16.11,
    historyOverview: 'قرية تاريخية تقع جنوب شرق نابلس وتضم مقامات دينية وتاريخية قديمة.',
  },
  {
    nameAr: 'عقربا',
    nameEn: 'Aqraba',
    govEn: 'Nablus',
    munEn: 'Beita Municipality',
    lat: 32.1267,
    lng: 35.3447,
    elevationM: 660,
    areaKm2: 34.46,
    historyOverview: 'بلدة كبيرة تقع جنوب شرق نابلس وتمتد أراضيها نحو الأغوار الوسطى.',
  },
  {
    nameAr: 'برقة',
    nameEn: 'Burqa',
    govEn: 'Nablus',
    munEn: 'Sebastia Municipality',
    lat: 32.2994,
    lng: 35.1886,
    elevationM: 470,
    areaKm2: 18.48,
    historyOverview: 'قرية تقع شمال غرب نابلس على سفوح جبل القبيبات وتشتهر ببساتين الزيتون واللوز.',
  },
  {
    nameAr: 'حلحول',
    nameEn: 'Halhul',
    govEn: 'Hebron',
    munEn: 'Halhul Municipality',
    lat: 31.5808,
    lng: 35.1028,
    elevationM: 1004,
    areaKm2: 37.33,
    historyOverview: 'تقع شمال مدينة الخليل وتعد من أعلى المناطق المأهولة في فلسطين، وتشتهر بزراعة العنب.',
  },
  {
    nameAr: 'دورا',
    nameEn: 'Dura',
    govEn: 'Hebron',
    munEn: 'Dura Municipality',
    lat: 31.5067,
    lng: 35.0264,
    elevationM: 830,
    areaKm2: 95.4,
    historyOverview: 'مدينة تاريخية تقع جنوب غرب الخليل وتحيط بها عشرات الخرب والقرى الزراعية.',
    altNames: [{ name: 'أدورايم', type: VillageNameType.HISTORICAL, language: 'ar' }],
  },
  {
    nameAr: 'سعير',
    nameEn: 'Sair',
    govEn: 'Hebron',
    munEn: 'Halhul Municipality',
    lat: 31.5789,
    lng: 35.1436,
    elevationM: 870,
    areaKm2: 92.42,
    historyOverview: 'بلدة تقع شمال شرق الخليل وتشتهر بالينابيع والمحاجر وزراعة العنب.',
  },
  {
    nameAr: 'بتير',
    nameEn: 'Battir',
    govEn: 'Bethlehem',
    munEn: 'Beit Jala Municipality',
    lat: 31.7272,
    lng: 35.1372,
    elevationM: 600,
    areaKm2: 8.03,
    historyOverview: 'قرية تقع غرب بيت لحم، مدرجة على لائحة التراث العالمي لليونسكو بفضل مدرجاتها الزراعية ونظام الري الروماني.',
  },
  {
    nameAr: 'أرطاس',
    nameEn: 'Artas',
    govEn: 'Bethlehem',
    munEn: 'Beit Jala Municipality',
    lat: 31.6889,
    lng: 35.1869,
    elevationM: 690,
    areaKm2: 4.3,
    historyOverview: 'قرية تقع جنوب غرب بيت لحم بجوار برك سليمان التاريخية، وتتميز بخصوبة أراضيها.',
  },
  {
    nameAr: 'حوسان',
    nameEn: 'Husan',
    govEn: 'Bethlehem',
    munEn: 'Beit Jala Municipality',
    lat: 31.7097,
    lng: 35.1344,
    elevationM: 760,
    areaKm2: 7.25,
    historyOverview: 'قرية تقع غرب بيت لحم وتشتهر بالينابيع الطبيعية والمدرجات الزراعية.',
  },
  {
    nameAr: 'يعبد',
    nameEn: 'Yaabad',
    govEn: 'Jenin',
    munEn: 'Yaabad Municipality',
    lat: 32.4469,
    lng: 35.1636,
    elevationM: 360,
    areaKm2: 37.8,
    historyOverview: 'بلدة تقع جنوب غرب جنين، تشتهر بزراعة التبغ والزيتون وغابات البلوط المحيطة بها.',
  },
  {
    nameAr: 'عرابة',
    nameEn: 'Arraba',
    govEn: 'Jenin',
    munEn: 'Yaabad Municipality',
    lat: 32.4058,
    lng: 35.2022,
    elevationM: 350,
    areaKm2: 39.9,
    historyOverview: 'بلدة تقع جنوب غرب جنين، تضم قصور آل عبد الهادي التاريخية التي تعود للحقبة العثمانية.',
  },
  {
    nameAr: 'برقين',
    nameEn: 'Burqin',
    govEn: 'Jenin',
    munEn: 'Yaabad Municipality',
    lat: 32.4578,
    lng: 35.2603,
    elevationM: 260,
    areaKm2: 19.44,
    historyOverview: 'بلدة تقع غرب جنين وتضم كنيسة القديس جاورجيوس التي تعد من أقدم الكنائس في العالم.',
  },
  {
    nameAr: 'عنبتا',
    nameEn: 'Anabta',
    govEn: 'Tulkarm',
    munEn: 'Anabta Municipality',
    lat: 32.3075,
    lng: 35.1208,
    elevationM: 160,
    areaKm2: 15.45,
    historyOverview: 'بلدة تقع شرق طولكرم في وادي الشعير، وتشتهر ببساتين الزيتون والحمضيات.',
  },
  {
    nameAr: 'بلعا',
    nameEn: 'Balaa',
    govEn: 'Tulkarm',
    munEn: 'Anabta Municipality',
    lat: 32.3333,
    lng: 35.1131,
    elevationM: 430,
    areaKm2: 21.15,
    historyOverview: 'بلدة تقع شمال شرق طولكرم على تلة مرتفعة تشرف على السهل الساحلي.',
  },
  {
    nameAr: 'عتيل',
    nameEn: 'Attil',
    govEn: 'Tulkarm',
    munEn: 'Anabta Municipality',
    lat: 32.3694,
    lng: 35.0714,
    elevationM: 100,
    areaKm2: 7.33,
    historyOverview: 'بلدة تقع شمال طولكرم في منطقة الشعراوية وتشتهر بالزراعة المحمية والحمضيات.',
  },
  {
    nameAr: 'عزون',
    nameEn: 'Azzun',
    govEn: 'Qalqilya',
    munEn: 'Azzun Municipality',
    lat: 32.1767,
    lng: 35.0558,
    elevationM: 270,
    areaKm2: 23.47,
    historyOverview: 'بلدة تقع شرق مدينة قلقيلية وتشتهر ببساتين الحمضيات والزيتون.',
  },
  {
    nameAr: 'جيوس',
    nameEn: 'Jayyus',
    govEn: 'Qalqilya',
    munEn: 'Azzun Municipality',
    lat: 32.2019,
    lng: 35.0369,
    elevationM: 220,
    areaKm2: 12.57,
    historyOverview: 'قرية تقع شمال شرق قلقيلية وتشتهر بالينابيع والزراعة المروية.',
  },
  {
    nameAr: 'بديا',
    nameEn: 'Biddya',
    govEn: 'Salfit',
    munEn: 'Biddya Municipality',
    lat: 32.1144,
    lng: 35.0772,
    elevationM: 320,
    areaKm2: 13.86,
    historyOverview: 'بلدة تقع شمال غرب سلفيت وتعد مركزاً تجارياً وزراعياً لقرى غرب سلفيت.',
  },
  {
    nameAr: 'كفل حارس',
    nameEn: 'Kifl Haris',
    govEn: 'Salfit',
    munEn: 'Biddya Municipality',
    lat: 32.1172,
    lng: 35.1583,
    elevationM: 490,
    areaKm2: 9.39,
    historyOverview: 'بلدة تقع شمال سلفيت وتضم عدداً من المقامات التاريخية والمعاصر القديمة.',
  },
  {
    nameAr: 'العوجا',
    nameEn: 'Al-Auja',
    govEn: 'Jericho and the Jordan Valley',
    munEn: 'Al-Auja Municipality',
    lat: 31.9469,
    lng: 35.4622,
    elevationM: -230,
    areaKm2: 106.9,
    historyOverview: 'قرية زراعية تقع شمال مدينة أريحا وتشتهر بنبع العوجا وزراعة الموز والنخيل والحمضيات.',
  },
];

async function seedVillages() {
  await AppDataSource.initialize();

  const govRepo = AppDataSource.getRepository(GovernorateEntity);
  const munRepo = AppDataSource.getRepository(MunicipalityEntity);
  const villageRepo = AppDataSource.getRepository(VillageEntity);
  const nameRepo = AppDataSource.getRepository(VillageNameEntity);
  const relationRepo = AppDataSource.getRepository(VillageRelationEntity);

  // 1. Seed Governorates
  const govMap = new Map<string, GovernorateEntity>();
  for (const g of GOVERNORATES) {
    let gov = await govRepo.findOne({ where: { nameEn: g.nameEn } });
    if (!gov) {
      gov = await govRepo.save(govRepo.create(g));
    }
    govMap.set(g.nameEn, gov);
  }

  // 2. Seed Municipalities
  const munMap = new Map<string, MunicipalityEntity>();
  for (const m of MUNICIPALITIES) {
    const gov = govMap.get(m.govEn)!;
    let mun = await munRepo.findOne({ where: { nameEn: m.nameEn } });
    if (!mun) {
      mun = await munRepo.save(
        munRepo.create({
          governorateId: gov.id,
          nameAr: m.nameAr,
          nameEn: m.nameEn,
        }),
      );
    }
    munMap.set(m.nameEn, mun);
  }

  const villageMap = new Map<string, VillageEntity>();
  const allSeededVillages = Array.from(villageMap.values());
  await seedEconomyAndFacilitiesForVillages(AppDataSource, allSeededVillages, {
    activitiesPerVillage: 2,
    facilitiesPerVillage: 2,
    skipIfExists: true,
  });
  let createdCount = 0;

  for (const v of REAL_VILLAGES) {
    let village = await villageRepo.findOne({ where: { nameEn: v.nameEn } });
    if (!village) {
      const gov = govMap.get(v.govEn)!;
      const mun = munMap.get(v.munEn)!;
      village = await villageRepo.save(
        villageRepo.create({
          nameAr: v.nameAr,
          nameEn: v.nameEn,
          normalizedName: normalizeArabicText(v.nameAr),
          governorateId: gov.id,
          municipalityId: mun.id,
          location: {
            type: 'Point',
            coordinates: [v.lng, v.lat], // GeoJSON: [longitude, latitude]
          },
          elevationM: v.elevationM,
          areaKm2: v.areaKm2,
          historyOverview: v.historyOverview,
        }),
      );
      createdCount++;

      if (v.altNames?.length) {
        for (const alt of v.altNames) {
          await nameRepo.save(
            nameRepo.create({
              villageId: village.id,
              name: alt.name,
              nameType: alt.type,
              language: alt.language,
              notes: alt.notes ?? null,
            }),
          );
        }
      }
    }
    villageMap.set(v.nameEn, village);
  }

  const relationPairs: [string, string, VillageRelationType, number][] = [
    ['Lifta', 'Deir Yassin', VillageRelationType.NEIGHBOR, 2.1],
    ['Lifta', 'Ein Karem', VillageRelationType.NEIGHBOR, 4.3],
    ['Birzeit', 'Jifna', VillageRelationType.NEIGHBOR, 1.9],
    ['Nilin', 'Bilin', VillageRelationType.NEIGHBOR, 5.2],
    ['Sebastia', 'Burqa', VillageRelationType.NEIGHBOR, 2.7],
    ['Beita', 'Huwwara', VillageRelationType.NEIGHBOR, 3.1],
    ['Battir', 'Husan', VillageRelationType.NEIGHBOR, 2.0],
    ['Yaabad', 'Arraba', VillageRelationType.NEIGHBOR, 5.8],
  ];

  for (const [fromEn, toEn, relationType, distanceKm] of relationPairs) {
    const fromV = villageMap.get(fromEn);
    const toV = villageMap.get(toEn);
    if (!fromV || !toV) continue;

    const existing = await relationRepo.findOne({
      where: { villageId: fromV.id, relatedVillageId: toV.id },
    });
    const allSeededVillages = Array.from(villageMap.values());
      await seedEconomyAndFacilitiesForVillages(AppDataSource, allSeededVillages, {
        activitiesPerVillage: 2,
        facilitiesPerVillage: 2,
        skipIfExists: true,
      });
    if (!existing) {
      await relationRepo.save(
        relationRepo.create({
          villageId: fromV.id,
          relatedVillageId: toV.id,
          relationType,
          distanceKm,
        }),
      );
    }
  }
  console.log(
    `Seeded ${govMap.size} governorates, ${munMap.size} municipalities, and ${REAL_VILLAGES.length} real villages (${createdCount} newly inserted).`,
  );
  await AppDataSource.destroy();
}

seedVillages().catch((err) => {
  console.error('Error seeding real villages:', err);
  process.exit(1);
});