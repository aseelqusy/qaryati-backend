-- Real, sourced History & Heritage data (demo dataset alongside the synthetic seed).
--
-- Sources:
--   * UNESCO World Heritage Centre, "Palestine: Land of Olives and Vines -
--     Cultural Landscape of Southern Jerusalem, Battir" (inscribed 2014, List 1492).
--   * UNESCO Intangible Cultural Heritage, "The art of embroidery in Palestine,
--     practices, skills, knowledge and rituals" (inscribed 15 December 2021, 16.COM 8.B.30).
--   * UNESCO World Heritage Centre, "Sebastia" (List 1809).
--
-- Re-runnable: every row uses a fixed UUID and ON CONFLICT DO NOTHING.

BEGIN;

INSERT INTO sources (id, title, author, publisher, year, url, source_type, reliability)
VALUES
  (
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c01',
    'Palestine: Land of Olives and Vines – Cultural Landscape of Southern Jerusalem, Battir',
    NULL,
    'UNESCO World Heritage Centre',
    2014,
    'https://whc.unesco.org/en/list/1492',
    'unesco',
    5
  ),
  (
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c02',
    'The art of embroidery in Palestine, practices, skills, knowledge and rituals',
    NULL,
    'UNESCO Intangible Cultural Heritage',
    2021,
    'https://ich.unesco.org/en/RL/art-of-embroidery-in-palestine-practices-skills-knowledge-and-rituals-01722',
    'unesco',
    5
  ),
  (
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c03',
    'Sebastia',
    NULL,
    'UNESCO World Heritage Centre',
    NULL,
    'https://whc.unesco.org/en/list/1809',
    'unesco',
    5
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO villages (
  id, name_ar, name_en, normalized_name,
  history_overview, history_overview_source_id
)
VALUES
  (
    '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e01',
    'بتير',
    'Battir',
    'بتير',
    'قرية تقع جنوب غرب القدس في محافظة بيت لحم، اشتهرت بوديانها الزراعية المدرجة بالحجارة، بعضها مروي لمحاصيل السوق وبعضها بعل لزراعة العنب والزيتون. سُجّلت في قائمة التراث العالمي عام 2014 بقرار طارئ، وأُدرجت أيضاً في قائمة التراث العالمي المهدد بالخطر.',
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c01'
  ),
  (
    '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e02',
    'سبسطية',
    'Sabastiya',
    'سبسطيه',
    'موقع تل متعدد الطبقات شمال غرب نابلس، يُعرف بمدينة السامرة القديمة. صار حصناً في العصر الهلنستي، وأعاد هيرودوس تسميته «سبسطية» في العصر الروماني حين تحول إلى مستعمرة رومانية، ثم مقراً لأسقفية في العصر البيزنطي، مع آثار من العصر الصليبي والعثماني.',
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c03'
  )
ON CONFLICT (id) DO UPDATE
SET history_overview_source_id = EXCLUDED.history_overview_source_id
WHERE villages.history_overview_source_id IS NULL
  AND villages.history_overview = EXCLUDED.history_overview
  AND villages.deleted_at IS NULL;

INSERT INTO historical_events (id, village_id, title, description, event_year, source_id, status)
VALUES
  (
    '4d6e8f01-2b3c-4d4e-9f0a-1b2c3d4e5f01',
    '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e01',
    'إدراج بتير في قائمة التراث العالمي',
    'أُدرجت «فلسطين: أرض الزيتون والعنب – المشهد الثقافي لجنوب القدس، بتير» في قائمة التراث العالمي وفي قائمة التراث العالمي المهدد بالخطر عام 2014.',
    2014,
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c01',
    'verified'
  ),
  (
    '4d6e8f01-2b3c-4d4e-9f0a-1b2c3d4e5f02',
    '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e02',
    'هيرودوس يسمّي المدينة «سبسطية»',
    'في العصر الروماني أعاد هيرودوس تسمية المدينة «سبسطية»، ولاحقاً حصلت على مرتبة المستعمرة الرومانية في عهد سيبتيميوس سيفيروس.',
    NULL,
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c03',
    'verified'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO landmarks (id, village_id, name, category, description, location, source_id, status)
VALUES
  (
    '5e7f9001-3c4d-4e5f-a0b1-2c3d4e5f6a01',
    '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e01',
    'وديان بتير المدرجة',
    'archaeological',
    'سلسلة وديان زراعية ذات مصاطب حجرية، بعضها مروي لإنتاج خضار السوق وبعضها بعل للعنب والزيتون، مع نظام ري قديم يعتمد على الينابيع.',
    ST_SetSRID(ST_MakePoint(35.1339, 31.7331), 4326)::geography,
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c01',
    'verified'
  ),
  (
    '5e7f9001-3c4d-4e5f-a0b1-2c3d4e5f6a02',
    '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e02',
    'المسرح الروماني في سبسطية',
    'archaeological',
    'مسرح روماني محفور في السفح الشمالي الشرقي للتل، ضمن آثار المدينة الرومانية التي شملت أيضاً معبداً وشارعاً ذا أعمدة و forum.',
    NULL,
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c03',
    'verified'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO heritage_items (id, village_id, type, name, description, source_id)
VALUES
  (
    '6f809102-4d5e-4f60-b1c2-3d4e5f6a7b01',
    '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e01',
    'practice',
    'الزراعة المروية على المصاطب',
    'ممارسة زراعية تقوم على استغلال الينابيع لري مصاطب زراعية في الوديان، إلى جانب زراعة العنب والزيتون على المصاطب البعلية.',
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c01'
  ),
  (
    '6f809102-4d5e-4f60-b1c2-3d4e5f6a7b02',
    '3c5d7e90-1a2b-4c3d-8e9f-0a1b2c3d4e01',
    'craft',
    'التطريز الفلسطيني (تطريز)',
    'فن التطريز الفلسطيني المُدرج على القائمة التمثيلية للتراث الثقافي غير المادي عام 2021، وهو واسع الانتشار في قرى فلسطين ومنها بتير.',
    '8f1c2a40-5b1e-4f0a-9d2c-7e3b1a6f4c02'
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;
