BEGIN;

INSERT INTO historical_events (id, village_id, title, event_year, source_id, status)
SELECT
  md5('qaryati-generated-event-' || n)::uuid,
  'a780147e-5295-4a54-8d2e-bad07d39a541',
  'Generated historical event ' || n,
  1900 + (n % 125),
  'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0',
  'verified'
FROM generate_series(1, :'rows_per_table'::integer) AS series(n)
ON CONFLICT (id) DO NOTHING;

INSERT INTO landmarks (id, village_id, name, category, location, source_id, status)
SELECT
  md5('qaryati-generated-landmark-' || n)::uuid,
  'a780147e-5295-4a54-8d2e-bad07d39a541',
  'Generated landmark ' || n,
  'spring',
  ST_SetSRID(ST_MakePoint(35.21 + (n % 100) * 0.0001, 31.77), 4326)::geography,
  'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0',
  'verified'
FROM generate_series(1, :'rows_per_table'::integer) AS series(n)
ON CONFLICT (id) DO NOTHING;

INSERT INTO heritage_items (id, village_id, type, name, source_id)
SELECT
  md5('qaryati-generated-heritage-item-' || n)::uuid,
  'a780147e-5295-4a54-8d2e-bad07d39a541',
  CASE n % 3 WHEN 0 THEN 'craft' WHEN 1 THEN 'food' ELSE 'practice' END,
  'Generated heritage item ' || n,
  'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0'
FROM generate_series(1, :'rows_per_table'::integer) AS series(n)
ON CONFLICT (id) DO NOTHING;

COMMIT;