BEGIN;

INSERT INTO villages (id, name_ar, name_en, normalized_name, history_overview)
VALUES (
  'a780147e-5295-4a54-8d2e-bad07d39a541',
  'قرية تجريبية لاختبار التاريخ والتراث',
  'History and Heritage Test Village',
  'قريه تجريبيه لاختبار التاريخ والتراث',
  'نبذة تجريبية لفحص مسار القراءة.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO sources (id, title, source_type, reliability)
VALUES (
  'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0',
  'مصدر تجريبي لفحص التاريخ والتراث',
  'book',
  3
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO historical_events (id, village_id, title, event_year, source_id, status)
VALUES (
  'fad6bd4f-2d73-45f0-8cf5-b911fdb7e61d',
  'a780147e-5295-4a54-8d2e-bad07d39a541',
  'حدث تجريبي',
  1950,
  'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0',
  'verified'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO landmarks (id, village_id, name, category, location, source_id, status)
VALUES (
  'b38df01e-dc90-4ef0-89be-b52438c0a2cf',
  'a780147e-5295-4a54-8d2e-bad07d39a541',
  'معلم تجريبي',
  'spring',
  ST_SetSRID(ST_MakePoint(35.21, 31.77), 4326)::geography,
  'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0',
  'verified'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO heritage_items (id, village_id, type, name, source_id)
VALUES (
  'c430b7dd-ecb4-4dcf-8723-33423b2186d3',
  'a780147e-5295-4a54-8d2e-bad07d39a541',
  'craft',
  'تطريز تجريبي',
  'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0'
)
ON CONFLICT (id) DO NOTHING;

COMMIT;