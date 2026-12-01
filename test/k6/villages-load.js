import { check, sleep } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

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
    { duration: '10s', target: 10 },
    { duration: '20s', target: 20 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate<0.01'],
    villages_nearby_duration: ['p(95)<200'],
    villages_search_duration: ['p(95)<200'],
  },
};

export default function () {
  const point = nearbySamples[Math.floor(Math.random() * nearbySamples.length)];
  const nearbyUrl = `${baseUrl}/api/v1/villages/nearby?lat=${point.lat}&lng=${point.lng}&radiusKm=${point.radiusKm}`;
  const nearbyRes = http.get(nearbyUrl, { tags: { endpoint: 'nearby' } });
  nearbyDuration.add(nearbyRes.timings.duration);

  check(nearbyRes, {
    'nearby returns HTTP 200': (r) => r.status === 200,
    'nearby returns array': (r) => r.status === 200 && Array.isArray(r.json()),
  });

  const term = searchQueries[Math.floor(Math.random() * searchQueries.length)];
  const searchUrl = `${baseUrl}/api/v1/villages/search?q=${encodeURIComponent(term)}`;
  const searchRes = http.get(searchUrl, { tags: { endpoint: 'search' } });
  searchDuration.add(searchRes.timings.duration);

  check(searchRes, {
    'search returns HTTP 200': (r) => r.status === 200,
    'search returns array': (r) => r.status === 200 && Array.isArray(r.json()),
  });

  const govRes = http.get(`${baseUrl}/api/v1/governorates`, {
    tags: { endpoint: 'governorates' },
  });
  check(govRes, {
    'governorates returns HTTP 200': (r) => r.status === 200,
  });

  sleep(0.2);
}