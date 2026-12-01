
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { ConflictException } from '@nestjs/common';

import { AppModule } from '../src/app.module';

import { SourcesService } from '../src/modules/sources/sources.service';

import { CreatePopulationUseCase } from '../src/modules/population/application/use-cases/create-population.use-case';
import { UpdatePopulationUseCase } from '../src/modules/population/application/use-cases/update-population.use-case';
import { VerifyPopulationUseCase } from '../src/modules/population/application/use-cases/verify-population.use-case';
import { RejectPopulationUseCase } from '../src/modules/population/application/use-cases/reject-population.use-case';
import { DeletePopulationUseCase } from '../src/modules/population/application/use-cases/delete-population.use-case';

import {
  POPULATION_REPOSITORY,
  type PopulationRepositoryPort,
} from '../src/modules/population/domain/ports/population.repository.port';

import {
  SOURCES_REPOSITORY,
  type SourcesRepository,
} from '../src/modules/sources/repositories/sources.repository.interface';

async function main() {
  const app = await NestFactory.createApplicationContext(
    AppModule,
    { logger: ['error', 'warn'] },
  );

  const db = app.get(DataSource);

  const villageId = randomUUID();
  const userId = randomUUID();
  const sourceIds: string[] = [];

  let safeDatabase = false;

  try {
    const options = db.options;

    if (
      options.type !== 'postgres' ||
      !['localhost', '127.0.0.1'].includes(options.host ?? '') ||
      options.database !== 'qaryati_db'
    ) {
      throw new Error('This test requires the local database');
    }

    safeDatabase = true;

    const sources = app.get(SourcesService);
    const create = app.get(CreatePopulationUseCase);
    const update = app.get(UpdatePopulationUseCase);
    const verify = app.get(VerifyPopulationUseCase);
    const reject = app.get(RejectPopulationUseCase);
    const remove = app.get(DeletePopulationUseCase);

    const repository =
      app.get<PopulationRepositoryPort>(POPULATION_REPOSITORY);

    const sourceRepository =
      app.get<SourcesRepository>(SOURCES_REPOSITORY);

    // Prepare isolated test village

    await db.query(
      `INSERT INTO villages
       (id, name_ar, name_en, normalized_name)
       VALUES ($1, $2, $3, $4)`,
      [
        villageId,
        'قرية اختبار',
        `Integration Test ${villageId}`,
        `integration-${villageId}`,
      ],
    );

    // 1. Create source

    const source = await sources.create(
      {
        title: `Integration Source ${villageId}`,
        sourceType: 'report',
        reliability: 5,
      },
      userId,
    );

    sourceIds.push(source.id);

    const savedSource = await sources.findById(source.id);

    assert.equal(savedSource.reliability, 5);

    console.log('PASS: Source creation');

    // 2. Update source

    const updatedSource = await sources.update(
      source.id,
      { reliability: 4 },
      userId,
      'editor',
    );

    assert.equal(updatedSource.reliability, 4);

    console.log('PASS: Source update');

    // 3. Create population record

    const command = {
      villageId,
      value: 1000,
      referenceYear: 2020,
      sourceId: source.id,
      createdBy: userId,
    };

    const created = await create.execute(command);

    const id = created.record.toPrimitives().id;

    let saved = await repository.findById(id);

    assert.equal(saved?.toPrimitives().value, 1000);
    assert.equal(saved?.toPrimitives().status, 'pending');
    assert.equal(saved?.toPrimitives().version, 1);

    console.log('PASS: Population creation');

    // 4. Reject duplicate records

    await assert.rejects(
      () => create.execute(command),
      ConflictException,
    );

    console.log('PASS: Duplicate prevention');

    // 5. Update population record

    const staleRecord = await repository.findById(id);

    const updated = await update.execute({
      id,
      value: 1500,
      expectedVersion: 1,
      userId,
      role: 'editor',
    });

    assert.equal(updated.record.toPrimitives().value, 1500);
    assert.equal(updated.record.toPrimitives().version, 2);

    console.log('PASS: Population update');

    // 6. Optimistic locking

    await assert.rejects(
      () => update.execute({
        id,
        value: 9000,
        expectedVersion: 1,
        userId,
        role: 'editor',
      }),
      ConflictException,
    );

    assert.ok(staleRecord);

    const staleUpdate = await repository.update(
      staleRecord,
      1,
    );

    assert.equal(staleUpdate, false);

    saved = await repository.findById(id);

    assert.equal(saved?.toPrimitives().value, 1500);
    assert.equal(saved?.toPrimitives().version, 2);

    console.log('PASS: Optimistic locking');

    // 7. Verify record

    const verified = await verify.execute({
      id,
      expectedVersion: 2,
      userId,
      role: 'verifier',
    });

    assert.equal(verified.toPrimitives().status, 'verified');
    assert.equal(verified.toPrimitives().version, 3);

    console.log('PASS: Population verification');

    // 8. Editing verified data resets it to pending

    const edited = await update.execute({
      id,
      value: 1600,
      expectedVersion: 3,
      userId,
      role: 'editor',
    });

    assert.equal(edited.record.toPrimitives().status, 'pending');
    assert.equal(edited.record.toPrimitives().version, 4);

    console.log('PASS: Verified record resets to pending');

    // 9. Reject population record

    const rejected = await reject.execute({
      id,
      expectedVersion: 4,
      userId,
      role: 'verifier',
      reason: 'Integration test rejection',
    });

    assert.equal(rejected.toPrimitives().status, 'rejected');
    assert.equal(rejected.toPrimitives().version, 5);
    assert.equal(
      rejected.toPrimitives().rejectionReason,
      'Integration test rejection',
    );

    console.log('PASS: Population rejection');

    // 10. Soft delete population record

    await remove.execute({
      id,
      expectedVersion: 5,
      userId,
      role: 'admin',
    });

    assert.equal(await repository.findById(id), null);

    const rows = await db.query(
      `SELECT deleted_at, version
       FROM population_records
       WHERE id = $1`,
      [id],
    );

    assert.equal(rows.length, 1);
    assert.ok(rows[0].deleted_at);
    assert.equal(rows[0].version, 6);

    console.log('PASS: Population soft delete');

    // 11. Test deletion of an unused source

    const unusedSource = await sources.create(
      {
        title: `Unused Test Source ${villageId}`,
        sourceType: 'report',
        reliability: 3,
      },
      userId,
    );

    sourceIds.push(unusedSource.id);

    assert.equal(
      await sourceRepository.softDelete(unusedSource.id),
      true,
    );

    assert.equal(
      await sourceRepository.findById(unusedSource.id),
      null,
    );

    console.log('PASS: Source repository soft delete');

    console.log('\nALL 11 INTEGRATION CHECKS PASSED');

  } finally {
    try {
      if (safeDatabase) {
        await db.query(
          'DELETE FROM population_records WHERE village_id = $1',
          [villageId],
        );

        await db.query(
          'DELETE FROM villages WHERE id = $1',
          [villageId],
        );

        if (sourceIds.length > 0) {
          await db.query(
            'DELETE FROM sources WHERE id = ANY($1::uuid[])',
            [sourceIds],
          );
        }

        console.log('Integration test data cleaned up');
      }
    } finally {
      await app.close();
    }
  }
}

main().catch((error) => {
  console.error('INTEGRATION TEST FAILED:', error);
  process.exitCode = 1;
});
