
import { check, sleep } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

const villageId = 'a709d6cb-14cf-42b7-bbb9-18db14b6c8fb';

const activitiesDuration = new Trend(
  'economy_activities_duration',
  true,
);

const facilitiesDuration = new Trend(
  'economy_facilities_duration',
  true,
);

export const options = {
  stages: [
    { duration: '5s', target: 5 },
    { duration: '20s', target: 10 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const activitiesRes = http.get(
    `${baseUrl}/api/v1/villages/${villageId}/economic-activities?page=1&size=10`,
    { tags: { endpoint: 'economic-activities' } },
  );

  activitiesDuration.add(activitiesRes.timings.duration);

  check(activitiesRes, {
    'economic activities returns HTTP 200':
      (r) => r.status === 200,
    'economic activities returns items':
      (r) => r.status === 200 &&
        Array.isArray(r.json('items')),
  });

  const facilitiesRes = http.get(
    `${baseUrl}/api/v1/villages/${villageId}/facilities?page=1&size=10`,
    { tags: { endpoint: 'facilities' } },
  );

  facilitiesDuration.add(facilitiesRes.timings.duration);

  check(facilitiesRes, {
    'facilities returns HTTP 200':
      (r) => r.status === 200,
    'facilities returns items':
      (r) => r.status === 200 &&
        Array.isArray(r.json('items')),
  });

  sleep(0.2);
}
