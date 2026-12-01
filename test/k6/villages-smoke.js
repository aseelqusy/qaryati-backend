import { check } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

const listDuration = new Trend('villages_list_duration', true);
const detailDuration = new Trend('villages_detail_duration', true);
const nearbyDuration = new Trend('villages_nearby_duration', true);
const searchDuration = new Trend('villages_search_duration', true);

export const options = {
  vus: 1,
  iterations: 5,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
    http_req_duration: ['p(95)<250'],
  },
};

export function setup() {
  const res = http.get(`${baseUrl}/api/v1/villages?page=1&limit=10`);
  if (res.status !== 200) {
    throw new Error(`Setup failed: GET /api/v1/villages returned ${res.status}`);
  }
  const body = res.json();
  const ids = Array.isArray(body?.data) ? body.data.map((v) => v.id) : [];
  if (ids.length === 0) {
    throw new Error('Setup failed: no villages found in database (run seed:bulk first)');
  }
  return { villageIds: ids };
}

export default function (data) {
  const villageId = data.villageIds[__ITER % data.villageIds.length];

  const listRes = http.get(`${baseUrl}/api/v1/villages?page=1&limit=20`, {
    tags: { endpoint: 'list' },
  });
  listDuration.add(listRes.timings.duration);
  check(listRes, {
    'list returns HTTP 200': (r) => r.status === 200,
    'list returns paginated data': (r) =>
      r.status === 200 && Array.isArray(r.json('data')),
  });

  const detailRes = http.get(`${baseUrl}/api/v1/villages/${villageId}`, {
    tags: { endpoint: 'detail' },
  });
  detailDuration.add(detailRes.timings.duration);
  check(detailRes, {
    'detail returns HTTP 200': (r) => r.status === 200,
    'detail matches requested id': (r) =>
      r.status === 200 && r.json('id') === villageId,
  });

  const nearbyRes = http.get(
    `${baseUrl}/api/v1/villages/nearby?lat=31.97&lng=35.2&radiusKm=10`,
    { tags: { endpoint: 'nearby' } },
  );
  nearbyDuration.add(nearbyRes.timings.duration);
  check(nearbyRes, {
    'nearby returns HTTP 200': (r) => r.status === 200,
    'nearby returns array': (r) => r.status === 200 && Array.isArray(r.json()),
  });

  const searchRes = http.get(
    `${baseUrl}/api/v1/villages/search?q=${encodeURIComponent('بيرزيت')}`,
    { tags: { endpoint: 'search' } },
  );
  searchDuration.add(searchRes.timings.duration);
  check(searchRes, {
    'search returns HTTP 200': (r) => r.status === 200,
    'search returns array': (r) => r.status === 200 && Array.isArray(r.json()),
  });
}