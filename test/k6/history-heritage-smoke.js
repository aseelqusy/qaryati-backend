import { check } from 'k6';
import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
const villageId = 'a780147e-5295-4a54-8d2e-bad07d39a541';
const sourceId = 'daef81ab-b3c1-4b6e-a91f-40a8c64b2ca0';
const villagePath = `/api/v1/villages/${villageId}`;

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

function checkResponse(path, label, matches) {
  const response = http.get(`${baseUrl}${path}`);

  check(response, {
    [`${label} returns HTTP 200`]: (res) => res.status === 200,
    [`${label} returns the seed data`]: (res) =>
      res.status === 200 && matches(res.json()),
  });
}

export default function () {
  checkResponse(`/villages/${villageId}/history/overview`, 'History overview', (body) =>
    body.villageId === villageId && Boolean(body.historyOverview),
  );

  checkResponse(`${villagePath}/historical-events`, 'Historical events', (body) =>
    Array.isArray(body) && body.some((event) =>
      event.id === 'fad6bd4f-2d73-45f0-8cf5-b911fdb7e61d' &&
      event.eventYear === 1950 && event.sourceId === sourceId,
    ),
  );

  checkResponse(`${villagePath}/landmarks`, 'Landmarks', (body) =>
    Array.isArray(body) && body.some((landmark) =>
      landmark.id === 'b38df01e-dc90-4ef0-89be-b52438c0a2cf' &&
      landmark.location?.longitude === 35.21 &&
      landmark.location?.latitude === 31.77,
    ),
  );

  checkResponse(`${villagePath}/heritage-items`, 'Heritage items', (body) =>
    Array.isArray(body) && body.some((item) =>
      item.id === 'c430b7dd-ecb4-4dcf-8723-33423b2186d3' &&
      item.type === 'craft' && item.sourceId === sourceId,
    ),
  );
}