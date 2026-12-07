import http from 'k6/http';
import { check, fail } from 'k6';
import { Trend, Counter, Rate } from 'k6/metrics';
import exec from 'k6/execution';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3002';

const writeDuration = new Trend('auth_write_duration', true);

const createDuration = new Trend('auth_create_user_duration', true);
const emailDuration = new Trend('auth_update_email_duration', true);
const roleDuration = new Trend('auth_update_role_duration', true);
const statusDuration = new Trend('auth_update_status_duration', true);
const deleteDuration = new Trend('auth_delete_user_duration', true);

const writeRequests = new Counter('auth_write_requests');
const writeErrors = new Rate('auth_write_errors');

export const options = {
  scenarios: {
    auth_write: {
      executor: 'shared-iterations',
      vus: 5,
      iterations: 20,
      maxDuration: '60s',
    },
  },

  summaryTrendStats: [
    'avg',
    'min',
    'med',
    'max',
    'p(95)',
    'p(99)',
  ],

  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
    auth_write_errors: ['rate==0'],
    auth_write_requests: ['count==100'],
    auth_write_duration: ['p(95)<1000'],
  },
};

const jsonHeaders = {
  'Content-Type': 'application/json',
};

function authHeaders(token) {
  return {
    ...jsonHeaders,
    Authorization: `Bearer ${token}`,
  };
}

function recordWrite(response, metric, expectedStatus) {
  metric.add(response.timings.duration);
  writeDuration.add(response.timings.duration);
  writeRequests.add(1);
  writeErrors.add(response.status !== expectedStatus);
}

// Login once before the performance test
export function setup() {
  if (__ENV.CONFIRM_TEST_DB !== 'true') {
    fail('Use an isolated test database only');
  }

  if (!__ENV.TEST_PASSWORD) {
    fail('TEST_PASSWORD is required');
  }

  const response = http.post(
    `${baseUrl}/api/v1/auth/login`,
    JSON.stringify({
      email: __ENV.TEST_ADMIN_EMAIL || 'admin@example.com',
      password: __ENV.TEST_PASSWORD,
    }),
    {
      headers: jsonHeaders,
      tags: { endpoint: 'admin_login' },
    },
  );

  const success = check(response, {
    'Admin login successful': (r) =>
      r.status === 200,

    'Admin received tokens': (r) =>
      r.status === 200 &&
      !!r.json('accessToken') &&
      !!r.json('refreshToken'),
  });

  if (!success) {
    fail(`Admin login failed: ${response.status}`);
  }

  return {
    token: response.json('accessToken'),
    refreshToken: response.json('refreshToken'),
    runId: `${Date.now()}-${Math.floor(Math.random() * 1000000)}`,
  };
}

export default function (data) {
  const iteration = exec.scenario.iterationInTest;

  const uniqueId = `${data.runId}-${iteration}`;

  const email = `auth-write-${uniqueId}@example.test`;

  const updatedEmail =
    `auth-write-updated-${uniqueId}@example.test`;

  const headers = authHeaders(data.token);

  // 1. Create User
  const createRes = http.post(
    `${baseUrl}/api/v1/users`,
    JSON.stringify({
      email,
      password: `Benchmark!${uniqueId}`,
      role: 'viewer',
    }),
    {
      headers,
      tags: { endpoint: 'create_user' },
    },
  );

  recordWrite(createRes, createDuration, 201);

  const created = check(createRes, {
    'User created successfully': (r) =>
      r.status === 201,

    'Created user has correct email': (r) =>
      r.status === 201 && r.json('email') === email,

    'Created user has viewer role': (r) =>
      r.status === 201 && r.json('role') === 'viewer',

    'Password hash is not exposed': (r) =>
      r.status === 201 &&
      !('passwordHash' in r.json()) &&
      !('password_hash' in r.json()) &&
      !('password' in r.json()),

    'Created user has ID': (r) =>
      r.status === 201 && !!r.json('id'),
  });

  if (!created) {
    fail(`User creation failed: ${createRes.status}`);
  }

  const userId = createRes.json('id');

  // 2. Update User Email
  const emailRes = http.patch(
    `${baseUrl}/api/v1/users/${userId}`,
    JSON.stringify({
      email: updatedEmail,
    }),
    {
      headers,
      tags: {
        endpoint: 'update_email',
        name: 'PATCH /api/v1/users/:id',
      },
    },
  );

  recordWrite(emailRes, emailDuration, 200);

  check(emailRes, {
    'Email updated successfully': (r) =>
      r.status === 200,

    'Updated email is correct': (r) =>
      r.status === 200 &&
      r.json('email') === updatedEmail,
  });

  // 3. Update User Role
  const roleRes = http.patch(
    `${baseUrl}/api/v1/users/${userId}/role`,
    JSON.stringify({
      role: 'editor',
    }),
    {
      headers,
      tags: {
        endpoint: 'update_role',
        name: 'PATCH /api/v1/users/:id/role',
      },
    },
  );

  recordWrite(roleRes, roleDuration, 200);

  check(roleRes, {
    'Role updated successfully': (r) =>
      r.status === 200,

    'Updated role is editor': (r) =>
      r.status === 200 &&
      r.json('role') === 'editor',
  });

  // 4. Deactivate User
  const statusRes = http.patch(
    `${baseUrl}/api/v1/users/${userId}/status`,
    JSON.stringify({
      isActive: false,
    }),
    {
      headers,
      tags: {
        endpoint: 'update_status',
        name: 'PATCH /api/v1/users/:id/status',
      },
    },
  );

  recordWrite(statusRes, statusDuration, 200);

  check(statusRes, {
    'Status updated successfully': (r) =>
      r.status === 200,

    'User is inactive': (r) =>
      r.status === 200 &&
      r.json('isActive') === false,
  });

  // 5. Soft Delete User
  const deleteRes = http.del(
    `${baseUrl}/api/v1/users/${userId}`,
    null,
    {
      headers,
      tags: {
        endpoint: 'delete_user',
        name: 'DELETE /api/v1/users/:id',
      },
    },
  );

  recordWrite(deleteRes, deleteDuration, 204);

  check(deleteRes, {
    'User deleted successfully': (r) =>
      r.status === 204,
  });
}

// Revoke the benchmark refresh token
export function teardown(data) {
  const logoutRes = http.post(
    `${baseUrl}/api/v1/auth/logout`,
    JSON.stringify({
      refreshToken: data.refreshToken,
    }),
    {
      headers: jsonHeaders,
      tags: { endpoint: 'admin_logout' },
    },
  );

  check(logoutRes, {
    'Admin logout successful': (r) =>
      r.status === 204,
  });
}