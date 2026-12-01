import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

const villageId =
  '92bb0000-0000-4000-8000-000000000001';

const path =
  `/api/v1/villages/${villageId}/population-records`;

const populationDuration = new Trend(
  'population_duration', true
);

const growthDuration = new Trend(
  'growth_duration', true
);

const sourcesDuration = new Trend(
  'sources_duration', true
);

export const options = {
  vus: 5,
  duration: '20s',

  summaryTrendStats: [
    'avg', 'min', 'med', 'max', 'p(90)', 'p(95)'
  ],

  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

export default function () {
  const population = http.get(
    `${baseUrl}${path}?page=1&size=20`
  );

  populationDuration.add(population.timings.duration);

  check(population, {
    'Population returns 200': (r) => r.status === 200,
    'Population pagination works': (r) =>
      r.status === 200 &&
      r.json().data.length === 20 &&
      r.json().meta.total === 100,
  });

  const growth = http.get(
    `${baseUrl}${path}/growth`
  );

  growthDuration.add(growth.timings.duration);

  check(growth, {
    'Growth returns 200': (r) => r.status === 200,
    'Growth returns data': (r) =>
      r.status === 200 &&
      Array.isArray(r.json()) &&
      r.json().length === 100,
  });

  const sources = http.get(
    `${baseUrl}/api/v1/sources?page=1&size=20`
  );

  sourcesDuration.add(sources.timings.duration);

  check(sources, {
    'Sources returns 200': (r) => r.status === 200,
    'Sources returns data': (r) =>
      r.status === 200 &&
      r.json().data.length > 0,
  });

  sleep(0.5);
}