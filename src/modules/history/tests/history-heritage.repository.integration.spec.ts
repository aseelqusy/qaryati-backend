import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';

import type { CurrentUserPayload } from '../../../common/decorators/current-user.decorator';
import { AppDataSource } from '../../../database/data-source';
import { LandmarksService } from '../../heritage/landmarks.service';
import { TypeOrmHeritageItemsRepository } from '../../heritage/repositories/typeorm-heritage-items.repository';
import { TypeOrmLandmarksRepository } from '../../heritage/repositories/typeorm-landmarks.repository';
import { TypeOrmAuditRepository } from '../../audit/repositories/typeorm-audit.repository';
import { DatabaseAuditService } from '../../audit/services/database-audit.service';
import { TypeOrmHistoricalEventsRepository } from '../repositories/typeorm-historical-events.repository';

const actor: CurrentUserPayload = {
  sub: '',
  email: 'integration@qaryati.local',
  role: 'admin',
};

let dataSource: DataSource;
let villageId: string;
let sourceId: string;

let events: TypeOrmHistoricalEventsRepository;
let landmarks: TypeOrmLandmarksRepository;
let items: TypeOrmHeritageItemsRepository;

const insertEvent = async (options: {
  year?: number | null;
  status?: 'pending' | 'verified' | 'rejected';
  title?: string;
}) => {
  const [row] = await dataSource.query<{ id: string; version: number }[]>(
    `INSERT INTO historical_events
       (village_id, title, event_year, source_id, status, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, version`,
    [
      villageId,
      options.title ?? 'حدث تكاملي',
      options.year ?? null,
      sourceId,
      options.status ?? 'verified',
      actor.sub,
    ],
  );

  return row;
};

describe('History and Heritage repositories - PostgreSQL Integration', () => {
  beforeAll(async () => {
    dataSource = await AppDataSource.initialize();

    villageId = randomUUID();
    sourceId = randomUUID();

    await dataSource.query(
      `INSERT INTO sources (id, title, source_type, reliability)
       VALUES ($1, $2, 'book', 4)`,
      [sourceId, 'مصدر تكاملي'],
    );

    await dataSource.query(
      `INSERT INTO villages (id, name_ar, name_en, normalized_name)
       VALUES ($1, $2, $3, $4)`,
      [villageId, 'قرية تكاملية', 'Integration Village', 'قريه تكامليه'],
    );

    actor.sub = randomUUID();

    events = new TypeOrmHistoricalEventsRepository(dataSource);
    landmarks = new TypeOrmLandmarksRepository(dataSource);
    items = new TypeOrmHeritageItemsRepository(dataSource);
  });

  afterEach(async () => {
    await dataSource.query('DELETE FROM historical_events WHERE village_id = $1', [villageId]);
    await dataSource.query('DELETE FROM landmarks WHERE village_id = $1', [villageId]);
    await dataSource.query('DELETE FROM heritage_items WHERE village_id = $1', [villageId]);
  });

  afterAll(async () => {
    if (!dataSource?.isInitialized) {
      return;
    }

    await dataSource.query('DELETE FROM villages WHERE id = $1', [villageId]);
    await dataSource.query('DELETE FROM sources WHERE id = $1', [sourceId]);
    await dataSource.destroy();
  });

  it('paginates verified historical events without overlap', async () => {
    for (let year = 2000; year < 2025; year += 1) {
      await insertEvent({ year });
    }

    const page1 = await events.findByVillage(villageId, {
      includeUnverified: false,
      limit: 10,
      offset: 0,
    });
    const page2 = await events.findByVillage(villageId, {
      includeUnverified: false,
      limit: 10,
      offset: 10,
    });
    const page3 = await events.findByVillage(villageId, {
      includeUnverified: false,
      limit: 10,
      offset: 20,
    });

    expect(page1).toHaveLength(10);
    expect(page2).toHaveLength(10);
    expect(page3).toHaveLength(5);

    const ids = [...page1, ...page2, ...page3].map((event) => event.id);
    expect(new Set(ids).size).toBe(25);

    const years = [...page1, ...page2, ...page3].map((event) => event.eventYear);
    expect(years).toEqual([...years].sort((a, b) => Number(a) - Number(b)));
  });

  it('hides pending historical events from public reads', async () => {
    await insertEvent({ year: 1950, status: 'verified' });
    await insertEvent({ year: 1960, status: 'pending' });

    const publicPage = await events.findByVillage(villageId, {
      includeUnverified: false,
      limit: 20,
      offset: 0,
    });
    const staffPage = await events.findByVillage(villageId, {
      includeUnverified: true,
      limit: 20,
      offset: 0,
    });

    expect(publicPage).toHaveLength(1);
    expect(publicPage[0].status).toBe('verified');
    expect(staffPage).toHaveLength(2);
  });

  it('returns landmark coordinates through PostGIS', async () => {
    const created = await dataSource.transaction((manager) =>
      landmarks.create(
        villageId,
        {
          name: 'عين تكاملية',
          category: 'spring',
          description: null,
          sourceId,
          location: { longitude: 35.21, latitude: 31.77 },
        },
        actor.sub,
        manager,
      ),
    );

    const [landmark] = await landmarks.findByVillage(villageId, {
      includeUnverified: true,
      limit: 20,
      offset: 0,
    });

    expect(landmark.id).toBe(created.id);
    expect(Number(landmark.location?.longitude)).toBeCloseTo(35.21, 4);
    expect(Number(landmark.location?.latitude)).toBeCloseTo(31.77, 4);
  });

  it('clears landmark coordinates when location is null', async () => {
    const created = await dataSource.transaction((manager) =>
      landmarks.create(
        villageId,
        {
          name: 'معلم للإزالة',
          category: 'spring',
          description: null,
          sourceId,
          location: { longitude: 35.2, latitude: 31.7 },
        },
        actor.sub,
        manager,
      ),
    );

    const cleared = await dataSource.transaction((manager) =>
      landmarks.update(
        created.id,
        {
          name: created.name,
          category: created.category,
          description: created.description,
          sourceId: created.sourceId,
          location: null,
        },
        created.version,
        manager,
      ),
    );

    expect(cleared?.location).toBeNull();
    expect(cleared?.version).toBe(created.version + 1);
  });

  it('hides pending landmarks from public reads', async () => {    await dataSource.transaction((manager) =>
      landmarks.create(
        villageId,
        {
          name: 'معلم معلق',
          category: 'shrine',
          description: null,
          sourceId,
          location: null,
        },
        actor.sub,
        manager,
      ),
    );

    const publicPage = await landmarks.findByVillage(villageId, {
      includeUnverified: false,
      limit: 20,
      offset: 0,
    });
    const staffPage = await landmarks.findByVillage(villageId, {
      includeUnverified: true,
      limit: 20,
      offset: 0,
    });

    expect(publicPage).toHaveLength(0);
    expect(staffPage).toHaveLength(1);
  });

  it('paginates heritage items with a stable order', async () => {    for (let index = 0; index < 7; index += 1) {
      await dataSource.transaction((manager) =>
        items.create(
          villageId,
          {
            type: index % 2 === 0 ? 'craft' : 'food',
            name: `عنصر ${index}`,
            description: null,
            sourceId,
          },
          actor.sub,
          manager,
        ),
      );
    }

    const first = await items.findByVillage(villageId, { limit: 3, offset: 0 });
    const second = await items.findByVillage(villageId, { limit: 3, offset: 3 });
    const third = await items.findByVillage(villageId, { limit: 3, offset: 6 });

    expect(first).toHaveLength(3);
    expect(second).toHaveLength(3);
    expect(third).toHaveLength(1);

    const ids = [...first, ...second, ...third].map((item) => item.id);
    expect(new Set(ids).size).toBe(7);
  });

  it('rejects stale versions and increments on success', async () => {
    const event = await insertEvent({ year: 1950 });

    const stale = await dataSource.transaction((manager) =>
      events.update(
        event.id,
        {
          title: 'عنوان محدث',
          description: null,
          eventYear: 1950,
          sourceId,
          status: 'pending',
        },
        event.version + 1,
        manager,
      ),
    );

    expect(stale).toBeNull();

    const updated = await dataSource.transaction((manager) =>
      events.update(
        event.id,
        {
          title: 'عنوان محدث',
          description: null,
          eventYear: 1950,
          sourceId,
          status: 'pending',
        },
        event.version,
        manager,
      ),
    );

    expect(updated?.version).toBe(event.version + 1);
    expect(updated?.status).toBe('pending');
  });

  it('soft deletes records and hides them from reads', async () => {
    const event = await insertEvent({ year: 1950 });

    const staleDelete = await dataSource.transaction((manager) =>
      events.softDelete(event.id, event.version + 5, manager),
    );
    expect(staleDelete).toBe(false);

    const deleted = await dataSource.transaction((manager) =>
      events.softDelete(event.id, event.version, manager),
    );
    expect(deleted).toBe(true);

    const [row] = await dataSource.query<{ version: number }[]>(
      'SELECT version FROM historical_events WHERE id = $1',
      [event.id],
    );
    expect(row.version).toBe(event.version + 1);

    const page = await events.findByVillage(villageId, {
      includeUnverified: true,
      limit: 20,
      offset: 0,
    });

    expect(page).toHaveLength(0);
  });

  it('writes an audit entry when a landmark is created', async () => {
    const audit = new DatabaseAuditService(
      new TypeOrmAuditRepository(),
      dataSource,
    );
    const service = new LandmarksService(
      new TypeOrmLandmarksRepository(dataSource),
      dataSource,
      audit,
    );

    const landmark = await service.create(
      villageId,
      { name: 'معلم موثق', category: 'spring', sourceId },
      actor,
    );

    const [entry] = await dataSource.query<
      { action: string; entity: string; userId: string | null; after: unknown }[]
    >(
      `SELECT action, entity, user_id AS "userId", after
       FROM audit_logs
       WHERE entity = 'landmarks' AND entity_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [landmark.id],
    );

    expect(entry).toBeDefined();
    expect(entry.action).toBe('create');
    expect(entry.userId).toBe(actor.sub);
    expect(entry.after).toMatchObject({ name: 'معلم موثق' });
  });
});
