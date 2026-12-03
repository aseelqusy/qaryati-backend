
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

    expect(getSpy).toHaveBeenCalledWith(
      '/search',
      {
        params: {
          q: 'Jit',
          format: 'jsonv2',
          limit: 1,
          countrycodes: 'ps',
        },
      },
    );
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

    expect(result?.displayName).toBe(
      'جت، قلقيلية، فلسطين',
    );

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
});
