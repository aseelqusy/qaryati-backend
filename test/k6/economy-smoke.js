import { check } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

const activitiesDuration = new Trend('economic_activities_duration', true);

const facilitiesDuration = new Trend('facilities_duration', true);

export const options = {
  vus: 1,
  iterations: 5,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
    http_req_duration: ['p(95)<500'],
  },
};

export function setup() {
  const res = http.get(`${baseUrl}/api/v1/villages?page=1&limit=10`);

  if (res.status !== 200) {
    throw new Error(`Setup failed: ${res.status}`);
  }

  const body = res.json();

  const ids = Array.isArray(body?.data) ? body.data.map((v) => v.id) : [];

  if (ids.length === 0) {
    throw new Error('Setup failed: no villages found');
  }

  return { villageIds: ids };
}

export default function (data) {
  const villageId = data.villageIds[__ITER % data.villageIds.length];

  const villagePath = `${baseUrl}/api/v1/villages/${villageId}`;

  const activitiesRes = http.get(
    `${villagePath}/economic-activities?page=1&size=10`,
    { tags: { endpoint: 'economic-activities' } },
  );

  activitiesDuration.add(activitiesRes.timings.duration);

  check(activitiesRes, {
    'economic activities returns HTTP 200': (r) => r.status === 200,

    'economic activities returns paginated data': (r) =>
      r.status === 200 &&
      Array.isArray(r.json('items')) &&
      typeof r.json('total') === 'number' &&
      r.json('page') === 1 &&
      r.json('size') === 10,
  });

  const facilitiesRes = http.get(`${villagePath}/facilities?page=1&size=10`, {
    tags: { endpoint: 'facilities' },
  });

  facilitiesDuration.add(facilitiesRes.timings.duration);

  check(facilitiesRes, {
    'facilities returns HTTP 200': (r) => r.status === 200,

    'facilities returns paginated data': (r) =>
      r.status === 200 &&
      Array.isArray(r.json('items')) &&
      typeof r.json('total') === 'number' &&
      r.json('page') === 1 &&
      r.json('size') === 10,
  });
}
