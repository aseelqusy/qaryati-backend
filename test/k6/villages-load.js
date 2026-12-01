import { check, sleep } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

const listDuration = new Trend('villages_list_duration', true);
const detailDuration = new Trend('villages_detail_duration', true);
const nearbyDuration = new Trend('villages_nearby_duration', true);
const searchDuration = new Trend('villages_search_duration', true);

const nearbySamples = [
  { lat: 31.97, lng: 35.2, radiusKm: 10 },
  { lat: 32.22, lng: 35.26, radiusKm: 10 },
  { lat: 31.53, lng: 35.09, radiusKm: 12 },
  { lat: 31.7, lng: 35.2, radiusKm: 8 },
  { lat: 32.46, lng: 35.3, radiusKm: 15 },
];

const searchQueries = [
  'بيرزيت',
  'رام الله',
  'نابلس',
  'بيت لحم',
  'الخليل',
  'أريحا',
  'جنين',
];

export const options = {
  stages: [
    { duration: '10s', target: 15 },
    { duration: '25s', target: 30 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate<0.01'],
    villages_list_duration: ['p(95)<200'],
    villages_detail_duration: ['p(95)<150'],
    villages_nearby_duration: ['p(95)<200'],
    villages_search_duration: ['p(95)<200'],
  },
};

export function setup() {
  const res = http.get(`${baseUrl}/api/v1/villages?page=1&limit=25`);
  const body = res.status === 200 ? res.json() : null;
  const ids = Array.isArray(body?.data) ? body.data.map((v) => v.id) : [];
  return { villageIds: ids };
}

export default function (data) {
  const page = (Math.floor(Math.random() * 5) + 1);
  const listRes = http.get(
    `${baseUrl}/api/v1/villages?page=${page}&limit=20`,
    { tags: { endpoint: 'list' } },
  );
  listDuration.add(listRes.timings.duration);
  check(listRes, {
    'list returns HTTP 200': (r) => r.status === 200,
  });

  if (data.villageIds.length > 0) {
    const id =
      data.villageIds[Math.floor(Math.random() * data.villageIds.length)];
    const detailRes = http.get(`${baseUrl}/api/v1/villages/${id}`, {
      tags: { endpoint: 'detail' },
    });
    detailDuration.add(detailRes.timings.duration);
    check(detailRes, {
      'detail returns HTTP 200': (r) => r.status === 200,
    });
  }

  const point = nearbySamples[Math.floor(Math.random() * nearbySamples.length)];
  const nearbyRes = http.get(
    `${baseUrl}/api/v1/villages/nearby?lat=${point.lat}&lng=${point.lng}&radiusKm=${point.radiusKm}`,
    { tags: { endpoint: 'nearby' } },
  );
  nearbyDuration.add(nearbyRes.timings.duration);
  check(nearbyRes, {
    'nearby returns HTTP 200': (r) => r.status === 200,
    'nearby returns array': (r) => r.status === 200 && Array.isArray(r.json()),
  });

  const term = searchQueries[Math.floor(Math.random() * searchQueries.length)];
  const searchRes = http.get(
    `${baseUrl}/api/v1/villages/search?q=${encodeURIComponent(term)}`,
    { tags: { endpoint: 'search' } },
  );
  searchDuration.add(searchRes.timings.duration);
  check(searchRes, {
    'search returns HTTP 200': (r) => r.status === 200,
    'search returns array': (r) => r.status === 200 && Array.isArray(r.json()),
  });

  sleep(0.1);
}