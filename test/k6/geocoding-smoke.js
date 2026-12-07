import { check, sleep } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

const geocodingDuration = new Trend('geocoding_search_duration', true);

export const options = {
  vus: 1,
  iterations: 5,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

export default function () {
  const query = 'Nablus, Palestine';

  const res = http.get(
    `${baseUrl}/api/v1/geocoding/search?query=${encodeURIComponent(query)}`,
    { tags: { endpoint: 'geocoding-search' } },
  );

  geocodingDuration.add(res.timings.duration);

  check(res, {
    'geocoding returns HTTP 200': (r) => r.status === 200,

    'geocoding returns valid latitude': (r) =>
      r.status === 200 &&
      typeof r.json('latitude') === 'number' &&
      Math.abs(r.json('latitude')) <= 90,

    'geocoding returns valid longitude': (r) =>
      r.status === 200 &&
      typeof r.json('longitude') === 'number' &&
      Math.abs(r.json('longitude')) <= 180,

    'geocoding returns display name': (r) =>
      r.status === 200 && Boolean(r.json('displayName')),

    'geocoding returns attribution': (r) =>
      r.status === 200 && Boolean(r.json('attribution')),
  });

  sleep(1);
}
