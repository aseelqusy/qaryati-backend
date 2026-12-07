
import { NominatimProvider } from './nominatim.provider';
import type { AxiosInstance } from 'axios';

describe('NominatimProvider', () => {
  let provider: NominatimProvider;
  let http: AxiosInstance;
  let getSpy: jest.SpyInstance;

  const configServiceMock = {
    get: jest.fn().mockReturnValue('Qaryati-Test/1.0'),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    provider = new NominatimProvider(configServiceMock as any);

    http = (provider as any).http as AxiosInstance;

    getSpy = jest.spyOn(http, 'get');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('geocode() returns coordinates and location details', async () => {
    getSpy.mockResolvedValue({
      data: [
        {
          lat: '32.21152',
          lon: '35.17176',
          display_name: 'Jit, Qalqilya, Palestine',
          type: 'village',
          category: 'place',
        },
      ],
    });

    const result = await provider.geocode('Jit');

    expect(result).toEqual({
      latitude: 32.21152,
      longitude: 35.17176,
      displayName: 'Jit, Qalqilya, Palestine',
      attribution: '© OpenStreetMap contributors',
      type: 'village',
      category: 'place',
    });

    expect(getSpy).toHaveBeenCalledWith('/search', {
      params: {
        q: 'Jit',
        format: 'jsonv2',
        limit: 1,
        countrycodes: 'ps',
      },
    });
  });

  it('geocode() returns null when no location is found', async () => {
    getSpy.mockResolvedValue({
      data: [],
    });

    const result = await provider.geocode('Unknown Village');

    expect(result).toBeNull();
  });

  it('geocode() returns null when optional type and category are missing', async () => {
    getSpy.mockResolvedValue({
      data: [
        {
          lat: '32.21152',
          lon: '35.17176',
          display_name: 'Jit, Palestine',
        },
      ],
    });

    const result = await provider.geocode('Jit');

    expect(result).toEqual(
      expect.objectContaining({
        latitude: 32.21152,
        longitude: 35.17176,
        type: null,
        category: null,
      }),
    );
  });

  it('geocode() uses class when category is missing', async () => {
    getSpy.mockResolvedValue({
      data: [
        {
          lat: '32.21152',
          lon: '35.17176',
          display_name: 'Jit, Palestine',
          type: 'village',
          class: 'place',
        },
      ],
    });

    const result = await provider.geocode('Jit');

    expect(result).toEqual(
      expect.objectContaining({
        type: 'village',
        category: 'place',
      }),
    );
  });

  it.each([
    ['invalid latitude', '95', '35.17176'],
    ['invalid longitude', '32.21152', '200'],
    ['non-numeric latitude', 'invalid', '35.17176'],
    ['non-numeric longitude', '32.21152', 'invalid'],
  ])('geocode() rejects %s', async (_description, lat, lon) => {
    getSpy.mockResolvedValue({
      data: [
        {
          lat,
          lon,
          display_name: 'Invalid location',
        },
      ],
    });

    await expect(provider.geocode('Jit')).rejects.toThrow(
      'Nominatim returned invalid coordinates',
    );
  });

  it('geocode() propagates HTTP errors', async () => {
    getSpy.mockRejectedValue(new Error('Network error'));

    await expect(provider.geocode('Jit')).rejects.toThrow(
      'Network error',
    );
  });

  it('geocode() supports Arabic location names', async () => {
    getSpy.mockResolvedValue({
      data: [
        {
          lat: '32.21152',
          lon: '35.17176',
          display_name: 'جت، قلقيلية، فلسطين',
          type: 'village',
          category: 'place',
        },
      ],
    });

    const result = await provider.geocode('جت');

    expect(result?.displayName).toBe('جت، قلقيلية، فلسطين');

    expect(getSpy).toHaveBeenCalledWith(
      '/search',
      expect.objectContaining({
        params: expect.objectContaining({
          q: 'جت',
          countrycodes: 'ps',
        }),
      }),
    );
  });

  it('retries the request after a network error', async () => {
    getSpy.mockRestore();

    const adapter = jest.fn()
      .mockImplementationOnce(async (config: any) => {
        throw Object.assign(new Error('Network Error'), {
          isAxiosError: true,
          code: 'ERR_NETWORK',
          config,
        });
      })
      .mockImplementationOnce(async (config: any) => ({
        data: [
          {
            lat: '32.21152',
            lon: '35.17176',
            display_name: 'Jit, Palestine',
            type: 'village',
            category: 'place',
          },
        ],
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }));

    http.defaults.adapter = adapter;

    const result = await provider.geocode('Jit');

    expect(adapter).toHaveBeenCalledTimes(2);
    expect(result?.latitude).toBe(32.21152);
  });

  it('retries when Nominatim returns HTTP 429', async () => {
    getSpy.mockRestore();

    const adapter = jest.fn()
      .mockImplementationOnce(async (config: any) => {
        throw Object.assign(new Error('Too Many Requests'), {
          isAxiosError: true,
          code: 'ERR_BAD_REQUEST',
          config,
          response: {
            status: 429,
            statusText: 'Too Many Requests',
            headers: {
              'retry-after': '0',
            },
            config,
            data: {},
          },
        });
      })
      .mockImplementationOnce(async (config: any) => ({
        data: [
          {
            lat: '32.21152',
            lon: '35.17176',
            display_name: 'Jit, Palestine',
            type: 'village',
            category: 'place',
          },
        ],
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }));

    http.defaults.adapter = adapter;

    const result = await provider.geocode('Jit');

    expect(adapter).toHaveBeenCalledTimes(2);
    expect(result?.longitude).toBe(35.17176);
  });

  it('retries the request after a timeout', async () => {
    getSpy.mockRestore();

    const adapter = jest.fn()
      .mockImplementationOnce(async (config: any) => {
        throw Object.assign(new Error('timeout exceeded'), {
          isAxiosError: true,
          code: 'ECONNABORTED',
          config,
        });
      })
      .mockImplementationOnce(async (config: any) => ({
        data: [
          {
            lat: '32.21152',
            lon: '35.17176',
            display_name: 'Jit, Palestine',
            type: 'village',
            category: 'place',
          },
        ],
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }));

    http.defaults.adapter = adapter;

    const result = await provider.geocode('Jit');

    expect(adapter).toHaveBeenCalledTimes(2);
    expect(result?.latitude).toBe(32.21152);
  });

  it('retries after HTTP 500', async () => {
    getSpy.mockRestore();

    const adapter = jest.fn()
      .mockImplementationOnce(async (config: any) => {
        throw Object.assign(new Error('Internal Server Error'), {
          isAxiosError: true,
          code: 'ERR_BAD_RESPONSE',
          config,
          response: {
            status: 500,
            statusText: 'Internal Server Error',
            headers: {},
            data: {},
            config,
          },
        });
      })
      .mockImplementationOnce(async (config: any) => ({
        data: [
          {
            lat: '32.21152',
            lon: '35.17176',
            display_name: 'Jit, Palestine',
            type: 'village',
            category: 'place',
          },
        ],
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }));

    http.defaults.adapter = adapter;

    const result = await provider.geocode('Jit');

    expect(adapter).toHaveBeenCalledTimes(2);
    expect(result?.longitude).toBe(35.17176);
  });

  it('does not retry after HTTP 400', async () => {
    getSpy.mockRestore();

    const adapter = jest.fn()
      .mockImplementation(async (config: any) => {
        throw Object.assign(new Error('Bad Request'), {
          isAxiosError: true,
          code: 'ERR_BAD_REQUEST',
          config,
          response: {
            status: 400,
            statusText: 'Bad Request',
            headers: {},
            data: {},
            config,
          },
        });
      });

    http.defaults.adapter = adapter;

    await expect(provider.geocode('Jit')).rejects.toThrow(
      'Bad Request',
    );

    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it('enforces at least one second between consecutive requests', async () => {
    getSpy.mockRestore();

    const requestTimes: number[] = [];

    const adapter = jest.fn().mockImplementation(
      async (config: any) => {
        requestTimes.push(Date.now());

        return {
          data: [
            {
              lat: '32.21152',
              lon: '35.17176',
              display_name: 'Jit, Palestine',
              type: 'village',
              category: 'place',
            },
          ],
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      },
    );

    http.defaults.adapter = adapter;

    await Promise.all([
      provider.geocode('Jit'),
      provider.geocode('Abu Dis'),
    ]);

    expect(adapter).toHaveBeenCalledTimes(2);

    const interval = requestTimes[1] - requestTimes[0];

    expect(interval).toBeGreaterThanOrEqual(950);
  });
});
