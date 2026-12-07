import { check } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
const password = __ENV.SEED_USER_PASSWORD;

const loginDuration = new Trend('auth_login_duration', true);
const refreshDuration = new Trend('auth_refresh_duration', true);
const usersDuration = new Trend('auth_users_duration', true);
const auditDuration = new Trend('auth_audit_duration', true);

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
    http_req_duration: ['p(95)<1000'],
  },
};

const jsonHeaders = {
  'Content-Type': 'application/json',
};

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export default function () {
  if (!password) {
    throw new Error('SEED_USER_PASSWORD is required');
  }

  // 1. Admin login
  const adminLogin = http.post(
    `${baseUrl}/api/v1/auth/login`,
    JSON.stringify({
      email: 'admin@example.com',
      password,
    }),
    {
      headers: jsonHeaders,
      tags: { endpoint: 'admin_login' },
    },
  );

  loginDuration.add(adminLogin.timings.duration);

  const adminOk = check(adminLogin, {
    'admin login returns 200': (r) => r.status === 200,
    'admin receives tokens': (r) =>
      r.status === 200 &&
      !!r.json('accessToken') &&
      !!r.json('refreshToken'),
  });

  if (!adminOk) {
    throw new Error('Admin login failed');
  }

  const adminToken = adminLogin.json('accessToken');
  const adminRefresh = adminLogin.json('refreshToken');

  // 2. Viewer login
  const viewerLogin = http.post(
    `${baseUrl}/api/v1/auth/login`,
    JSON.stringify({
      email: 'viewer@example.com',
      password,
    }),
    {
      headers: jsonHeaders,
      tags: { endpoint: 'viewer_login' },
    },
  );

  loginDuration.add(viewerLogin.timings.duration);

  const viewerOk = check(viewerLogin, {
    'viewer login returns 200': (r) => r.status === 200,
    'viewer receives tokens': (r) =>
      r.status === 200 &&
      !!r.json('accessToken') &&
      !!r.json('refreshToken'),
  });

  if (!viewerOk) {
    throw new Error('Viewer login failed');
  }

  const viewerToken = viewerLogin.json('accessToken');

  // 3. Invalid credentials
  const invalidLogin = http.post(
    `${baseUrl}/api/v1/auth/login`,
    JSON.stringify({
      email: 'admin@example.com',
      password: 'InvalidTestPassword123!',
    }),
    {
      headers: jsonHeaders,
      responseCallback: http.expectedStatuses(401),
      tags: { endpoint: 'invalid_login' },
    },
  );

  check(invalidLogin, {
    'invalid credentials return 401': (r) =>
      r.status === 401,
  });

  // 4. Admin access to users
  const usersRes = http.get(`${baseUrl}/api/v1/users`, {
    headers: authHeaders(adminToken),
    tags: { endpoint: 'users_admin' },
  });

  usersDuration.add(usersRes.timings.duration);

  check(usersRes, {
    'admin can access users': (r) => r.status === 200,
    'users response is an array': (r) =>
      r.status === 200 && Array.isArray(r.json()),
    'password hashes are not exposed': (r) =>
      r.status === 200 &&
      Array.isArray(r.json()) &&
      r.json().every((user) => !('passwordHash' in user)),
  });

  // 5. Viewer access denied
  const forbiddenRes = http.get(`${baseUrl}/api/v1/users`, {
    headers: authHeaders(viewerToken),
    responseCallback: http.expectedStatuses(403),
    tags: { endpoint: 'users_viewer' },
  });

  check(forbiddenRes, {
    'viewer access returns 403': (r) =>
      r.status === 403,
  });

  // 6. Access without token
  const unauthorizedRes = http.get(`${baseUrl}/api/v1/users`, {
    responseCallback: http.expectedStatuses(401),
    tags: { endpoint: 'users_unauthorized' },
  });

  check(unauthorizedRes, {
    'missing token returns 401': (r) =>
      r.status === 401,
  });

  // 7. Admin access to audit logs
  const auditRes = http.get(`${baseUrl}/api/v1/audit-logs`, {
    headers: authHeaders(adminToken),
    tags: { endpoint: 'audit_admin' },
  });

  auditDuration.add(auditRes.timings.duration);

  check(auditRes, {
    'admin can access audit logs': (r) =>
      r.status === 200,
    'audit response is an array': (r) =>
      r.status === 200 && Array.isArray(r.json()),
  });

  // 8. Refresh token rotation
  const refreshRes = http.post(
    `${baseUrl}/api/v1/auth/refresh`,
    JSON.stringify({
      refreshToken: adminRefresh,
    }),
    {
      headers: jsonHeaders,
      tags: { endpoint: 'refresh' },
    },
  );

  refreshDuration.add(refreshRes.timings.duration);

  const refreshOk = check(refreshRes, {
    'refresh returns 200': (r) => r.status === 200,
    'refresh returns new tokens': (r) =>
      r.status === 200 &&
      !!r.json('accessToken') &&
      !!r.json('refreshToken'),
    'refresh token is rotated': (r) =>
      r.status === 200 &&
      r.json('refreshToken') !== adminRefresh,
  });

  if (!refreshOk) {
    throw new Error('Token refresh failed');
  }

  const newRefreshToken = refreshRes.json('refreshToken');

  // 9. Logout
  const logoutRes = http.post(
    `${baseUrl}/api/v1/auth/logout`,
    JSON.stringify({
      refreshToken: newRefreshToken,
    }),
    {
      headers: jsonHeaders,
      tags: { endpoint: 'logout' },
    },
  );

  check(logoutRes, {
    'logout returns 204': (r) => r.status === 204,
  });

  // 10. Refresh after logout
  const revokedRes = http.post(
    `${baseUrl}/api/v1/auth/refresh`,
    JSON.stringify({
      refreshToken: newRefreshToken,
    }),
    {
      headers: jsonHeaders,
      responseCallback: http.expectedStatuses(401),
      tags: { endpoint: 'revoked_refresh' },
    },
  );

  check(revokedRes, {
    'revoked refresh token returns 401': (r) =>
      r.status === 401,
  });

  // 11. Revoke viewer refresh token
  const viewerLogout = http.post(
    `${baseUrl}/api/v1/auth/logout`,
    JSON.stringify({
      refreshToken: viewerLogin.json('refreshToken'),
    }),
    {
      headers: jsonHeaders,
      tags: { endpoint: 'viewer_logout' },
    },
  );

  check(viewerLogout, {
    'viewer logout returns 204': (r) =>
      r.status === 204,
  });
}