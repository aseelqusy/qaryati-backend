import { check } from 'k6';
import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
const villageId = 'a780147e-5295-4a54-8d2e-bad07d39a541';
const sourceId = 'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0';
const villagePath = `/api/v1/villages/${villageId}`;

// The generator script inserts rows that sort before the fixed seed rows,
// so list checks must walk pages until the seed row is found.
const pageSize = 100;
const maxPages = 50;

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

function getJson(path) {
  const response = http.get(`${baseUrl}${path}`);
  const body = response.status === 200 ? response.json() : null;
  return { response, body };
}

function checkResponse(path, label, matches) {
  const { response, body } = getJson(path);

  check(response, {
    [`${label} returns HTTP 200`]: (res) => res.status === 200,
    [`${label} returns the seed data`]: (res) =>
      res.status === 200 && matches(body),
  });
}

function scanPages(path, matches) {
  for (let page = 1; page <= maxPages; page += 1) {
    const { response, body } = getJson(`${path}?page=${page}&size=${pageSize}`);

    if (response.status !== 200 || !Array.isArray(body)) {
      return { status: response.status, found: false };
    }

    if (body.some(matches)) {
      return { status: 200, found: true };
    }

    // A short page means this was the last page.
    if (body.length < pageSize) {
      return { status: 200, found: false };
    }
  }

  return { status: 200, found: false };
}

function checkPaginatedList(path, label, matches) {
  const { status, found } = scanPages(path, matches);

  check(status, {
    [`${label} returns HTTP 200`]: (code) => code === 200,
    [`${label} returns the seed row on some page`]: () => found,
  });
}

function checkStableOrdering(path, label) {
  const first = getJson(`${path}?page=1&size=5`);
  const second = getJson(`${path}?page=1&size=5`);

  const ids = (body) => JSON.stringify(body.map((row) => row.id));
  const stable =
    first.response.status === 200 &&
    second.response.status === 200 &&
    ids(first.body) === ids(second.body);

  check(stable, {
    [`${label} has a stable page 1 order`]: (value) => value === true,
  });
}

export default function () {
  checkResponse(`${villagePath}/history/overview`, 'History overview', (body) =>
    body.villageId === villageId && Boolean(body.historyOverview),
  );

  checkPaginatedList(`${villagePath}/historical-events`, 'Historical events', (event) =>
    event.id === 'fad6bd4f-2d73-45f0-8cf5-b911fdb7e61d' &&
    event.eventYear === 1950 &&
    event.sourceId === sourceId,
  );

  checkPaginatedList(`${villagePath}/landmarks`, 'Landmarks', (landmark) =>
    landmark.id === 'b38df01e-dc90-4ef0-89be-b52438c0a2cf' &&
    landmark.location?.longitude === 35.21 &&
    landmark.location?.latitude === 31.77,
  );

  checkPaginatedList(`${villagePath}/heritage-items`, 'Heritage items', (item) =>
    item.id === 'c430b7dd-ecb4-4dcf-8723-33423b2186d3' &&
    item.type === 'craft' &&
    item.sourceId === sourceId,
  );

  checkStableOrdering(`${villagePath}/historical-events`, 'Historical events');
  checkStableOrdering(`${villagePath}/landmarks`, 'Landmarks');
  checkStableOrdering(`${villagePath}/heritage-items`, 'Heritage items');
}