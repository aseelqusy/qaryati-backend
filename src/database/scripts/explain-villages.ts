import 'reflect-metadata';
import { AppDataSource } from '../data-source';

async function runExplain() {
  await AppDataSource.initialize();

  try {
    const [{ count }] = await AppDataSource.query(
      `SELECT COUNT(*)::int AS count FROM villages WHERE deleted_at IS NULL`,
    );
    console.log(`\nActive villages in DB: ${count}\n`);

    const indexes = await AppDataSource.query(`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE tablename = 'villages'
      ORDER BY indexname;
    `);
    console.log('=== Indexes on "villages" ===');
    for (const idx of indexes) {
      console.log(`- ${idx.indexname}: ${idx.indexdef}`);
    }

    await AppDataSource.query(`ANALYZE villages;`);

    const nearbyPlan = await AppDataSource.query(
      `
      EXPLAIN (ANALYZE, BUFFERS)
      SELECT
        village.id,
        village.name_ar,
        ST_Distance(
          village.location,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
        ) / 1000 AS distance_km
      FROM villages village
      WHERE village.deleted_at IS NULL
        AND ST_DWithin(
          village.location,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
          $3
        )
      ORDER BY distance_km ASC;
      `,
      [35.2, 31.97, 10000],
    );

    console.log('\n=== EXPLAIN ANALYZE: PostGIS ST_DWithin Nearby (10km) ===');
    for (const row of nearbyPlan) {
      console.log(row['QUERY PLAN']);
    }

    const searchPlan = await AppDataSource.query(
      `
      EXPLAIN (ANALYZE, BUFFERS)
      SELECT village.id, village.name_ar, village.normalized_name
      FROM villages village
      WHERE village.deleted_at IS NULL
        AND village.normalized_name % $1
      ORDER BY similarity(village.normalized_name, $1) DESC;
      `,
      ['بيرزيت'],
    );

    console.log('\n=== EXPLAIN ANALYZE: pg_trgm Arabic Fuzzy Search ===');
    for (const row of searchPlan) {
      console.log(row['QUERY PLAN']);
    }
  } finally {
    await AppDataSource.destroy();
  }
}

runExplain().catch((err) => {
  console.error('EXPLAIN script failed:', err);
  process.exit(1);
});