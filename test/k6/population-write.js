import http from 'k6/http';
import { check, fail } from 'k6';
import { Trend } from 'k6/metrics';
import exec from 'k6/execution';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

const villageId =
  '92bb0000-0000-4000-8000-000000000001';

const path =
  `/api/v1/villages/${villageId}/population-records`;

const writeDuration = new Trend(
  'population_write_duration', true
);

export const options = {
  scenarios: {
    population_write: {
      executor: 'shared-iterations',
      vus: 5,
      iterations: 20,
      maxDuration: '60s',
    },
  },

  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

export function setup() {
  if (!__ENV.TEST_PASSWORD) {
    fail('TEST_PASSWORD is required');
  }

  const login = http.post(
    `${baseUrl}/api/v1/auth/login`,
    JSON.stringify({
      email: __ENV.TEST_EMAIL || 'editor@example.com',
      password: __ENV.TEST_PASSWORD,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  check(login, {
    'Login successful': (r) => r.status === 200,
  });

  if (login.status !== 200) {
    fail('Login failed');
  }

  const token =
    login.json().accessToken ||
    login.json().access_token;

  if (!token) {
    fail('Missing access token');
  }

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const source = http.post(
    `${baseUrl}/api/v1/sources`,
    JSON.stringify({
      title: `Synthetic Write Benchmark ${Date.now()}`,
      sourceType: 'synthetic',
      reliability: 5,
    }),
    { headers }
  );

  check(source, {
    'Benchmark source created': (r) => r.status === 201,
  });

  if (source.status !== 201) {
    fail(`Source creation failed: ${source.status}`);
  }

  return {
    token,
    sourceId: source.json().id,
  };
}

export default function (data) {
  const response = http.post(
    `${baseUrl}${path}`,
    JSON.stringify({
      value: 1000 + exec.scenario.iterationInTest,
      referenceYear: 1800 + exec.scenario.iterationInTest,
      sourceId: data.sourceId,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.token}`,
      },
    }
  );

  writeDuration.add(response.timings.duration);

  check(response, {
    'Population created': (r) =>
      r.status === 201,

    'Population is pending': (r) =>
      r.status === 201 &&
      r.json().record.status === 'pending',

    'Initial version is 1': (r) =>
      r.status === 201 &&
      r.json().record.version === 1,
  });
}