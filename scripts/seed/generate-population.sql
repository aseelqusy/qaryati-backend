BEGIN;

-- Synthetic data for performance testing only.

INSERT INTO villages (
  id, name_ar, name_en, normalized_name
)
VALUES (
  '92bb0000-0000-4000-8000-000000000001',
  'قرية اختبار الأداء',
  'Population Benchmark Village',
  'قرية اختبار الاداء'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO sources (
  id, title, source_type, reliability
)
SELECT
  (
    '93cc0000-0000-4000-8000-' ||
    lpad(to_hex(n), 12, '0')
  )::uuid,
  'Synthetic Population Source ' || n,
  'synthetic',
  1 + (n % 5)
FROM generate_series(
  1, (:'rows'::integer + 99) / 100
) AS series(n)
ON CONFLICT (id) DO NOTHING;

INSERT INTO population_records (
  id,
  village_id,
  reference_year,
  value,
  source_id,
  status,
  version
)
SELECT
  (
    '94dd0000-0000-4000-8000-' ||
    lpad(to_hex(n), 12, '0')
  )::uuid,

  '92bb0000-0000-4000-8000-000000000001',

  1900 + ((n - 1) % 100),

  1000 + ((n - 1) % 100) * 40 + (n % 13),

  (
    '93cc0000-0000-4000-8000-' ||
    lpad(to_hex(((n - 1) / 100) + 1), 12, '0')
  )::uuid,

  'verified',
  1

FROM generate_series(1, :'rows'::integer) AS series(n)
ON CONFLICT DO NOTHING;

COMMIT;