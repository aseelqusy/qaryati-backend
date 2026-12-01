BEGIN;

INSERT INTO sources (
  id, title, publisher, url, source_type, reliability
)
VALUES
(
  '91aa0000-0000-4000-8000-000000000001',
  'Projected Mid-Year Population for Bethlehem Governorate 2017-2021',
  'Palestinian Central Bureau of Statistics',
  'https://www.pcbs.gov.ps/portals/_rainbow/documents/bethleheme.html',
  'report',
  5
),
(
  '91aa0000-0000-4000-8000-000000000002',
  'Projected Mid-Year Population for Nablus Governorate 2017-2021',
  'Palestinian Central Bureau of Statistics',
  'https://www.pcbs.gov.ps/Portals/_Rainbow/Documents/NablusE.html',
  'report',
  5
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO villages (
  id, name_ar, name_en, normalized_name
)
SELECT
  '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e01',
  'بتير', 'Battir', 'بتير'
WHERE NOT EXISTS (
  SELECT 1 FROM villages WHERE name_ar = 'بتير'
)
ON CONFLICT DO NOTHING;

INSERT INTO villages (
  id, name_ar, name_en, normalized_name
)
SELECT
  '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e02',
  'سبسطية', 'Sabastiya', 'سبسطيه'
WHERE NOT EXISTS (
  SELECT 1 FROM villages WHERE name_ar = 'سبسطية'
)
ON CONFLICT DO NOTHING;

WITH population_data (
  village_name, reference_year, value, source_id
) AS (
  VALUES
    ('بتير', 2017, 4655, '91aa0000-0000-4000-8000-000000000001'),
    ('بتير', 2018, 4757, '91aa0000-0000-4000-8000-000000000001'),
    ('بتير', 2019, 4861, '91aa0000-0000-4000-8000-000000000001'),
    ('بتير', 2020, 4966, '91aa0000-0000-4000-8000-000000000001'),
    ('بتير', 2021, 5072, '91aa0000-0000-4000-8000-000000000001'),

    ('سبسطية', 2017, 3177, '91aa0000-0000-4000-8000-000000000002'),
    ('سبسطية', 2018, 3239, '91aa0000-0000-4000-8000-000000000002'),
    ('سبسطية', 2019, 3301, '91aa0000-0000-4000-8000-000000000002'),
    ('سبسطية', 2020, 3365, '91aa0000-0000-4000-8000-000000000002'),
    ('سبسطية', 2021, 3430, '91aa0000-0000-4000-8000-000000000002')
)
INSERT INTO population_records (
  id, village_id, reference_year,
  value, source_id, status, version
)
SELECT
  md5('population-real-' || v.id::text || '-' || p.reference_year)::uuid,
  v.id,
  p.reference_year,
  p.value,
  p.source_id::uuid,
  'verified',
  1
FROM population_data p
JOIN LATERAL (
  SELECT id FROM villages
  WHERE name_ar = p.village_name
    AND deleted_at IS NULL
  ORDER BY id
  LIMIT 1
) v ON TRUE
ON CONFLICT DO NOTHING;

COMMIT;