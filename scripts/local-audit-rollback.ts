import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';

import { AppDataSource } from '../src/database/data-source';

import {
  AuditService,
  NoopAuditService,
} from '../src/common/audit/audit-service.port';

import { SourcesWriteTransactionService } from '../src/modules/sources/sources-write-transaction.service';

import { PopulationWriteTransactionService } from '../src/modules/population/infrastructure/population-write-transaction.service';

const failingAudit: AuditService = {
  async record() {
    throw new Error('Intentional audit failure');
  },
};

async function main() {
  if (
    process.env.DB_HOST !== 'localhost' ||
    process.env.DB_NAME !== 'qaryati_db'
  ) {
    throw new Error('Local database required');
  }

  const db = await AppDataSource.initialize();

  const title = `Rollback Test ${randomUUID()}`;

  const fixtureTitle = `${title} Fixture`;

  try {
    const [user] = await db.query(
      `SELECT id FROM users
       WHERE email = $1 AND deleted_at IS NULL`,
      ['population-test-admin@example.test'],
    );

    const [village] = await db.query(
      `SELECT id FROM villages
       WHERE deleted_at IS NULL LIMIT 1`,
    );

    assert.ok(user);
    assert.ok(village);

    const sources = new SourcesWriteTransactionService(
      db,
      failingAudit,
    );

    const population = new PopulationWriteTransactionService(
      db,
      failingAudit,
    );

    // Test 1: Source creation rollback
    await assert.rejects(
      () => sources.create({
        title,
        sourceType: 'report',
        reliability: 5,
      }, user.id),
      /Intentional audit failure/,
    );

    const sourceRows = await db.query(
      'SELECT id FROM sources WHERE title = $1',
      [title],
    );

    assert.equal(sourceRows.length, 0);

    console.log('PASS: Source creation rollback');

    // Create isolated test fixture
    const fixtureService =
      new SourcesWriteTransactionService(
        db,
        new NoopAuditService(),
      );

    const source = await fixtureService.create({
      title: fixtureTitle,
      sourceType: 'report',
      reliability: 5,
    }, user.id);

    // Test 2: Source update rollback
    await assert.rejects(
      () => sources.update(
        source.id,
        { reliability: 2 },
        user.id,
        'admin',
      ),
      /Intentional audit failure/,
    );

    const [unchangedSource] = await db.query(
      'SELECT reliability FROM sources WHERE id = $1',
      [source.id],
    );

    assert.equal(unchangedSource.reliability, 5);

    console.log('PASS: Source update rollback');

    // Test 3: Population creation rollback
    await assert.rejects(
      () => population.create({
        villageId: village.id,
        value: 1000,
        referenceYear: 2025,
        sourceId: source.id,
        createdBy: user.id,
      }),
      /Intentional audit failure/,
    );

    const populationRows = await db.query(
      'SELECT id FROM population_records WHERE source_id = $1',
      [source.id],
    );

    assert.equal(populationRows.length, 0);

    console.log('PASS: Population creation rollback');

    console.log('ALL ROLLBACK TESTS PASSED');

  } finally {
    try {
      await db.query(
        `DELETE FROM population_records
         WHERE source_id IN (
           SELECT id FROM sources
           WHERE title IN ($1, $2)
         )`,
        [title, fixtureTitle],
      );

      await db.query(
        'DELETE FROM sources WHERE title IN ($1, $2)',
        [title, fixtureTitle],
      );

      console.log('Test data cleaned up');
    } finally {
      await db.destroy();
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});