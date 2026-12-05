import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalWorkerId = process.env.JEST_WORKER_ID;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    if (originalWorkerId === undefined) {
      delete process.env.JEST_WORKER_ID;
    } else {
      process.env.JEST_WORKER_ID = originalWorkerId;
    }
  });

  it('throws when DB_PASSWORD is missing', () => {
    delete process.env.JEST_WORKER_ID;
    expect(() =>
      validateEnv({ NODE_ENV: 'development', JWT_SECRET: '0123456789abcdef' }),
    ).toThrow('DB_PASSWORD is required and must not be empty.');
  });

  it('throws when JWT_SECRET is missing', () => {
    delete process.env.JEST_WORKER_ID;
    expect(() =>
      validateEnv({ NODE_ENV: 'development', DB_PASSWORD: 'password' }),
    ).toThrow('JWT_SECRET is required and must not be empty.');
  });

  it('throws when JWT_SECRET is shorter than 16 characters', () => {
    delete process.env.JEST_WORKER_ID;
    expect(() =>
      validateEnv({
        NODE_ENV: 'development',
        DB_PASSWORD: 'password',
        JWT_SECRET: 'short',
      }),
    ).toThrow('JWT_SECRET must be at least 16 characters long.');
  });

  it('throws when required values are empty', () => {
    delete process.env.JEST_WORKER_ID;
    expect(() =>
      validateEnv({
        NODE_ENV: 'development',
        DB_PASSWORD: '',
        JWT_SECRET: '',
      }),
    ).toThrow('DB_PASSWORD is required and must not be empty.');
  });

  it('returns a valid config unchanged', () => {
    delete process.env.JEST_WORKER_ID;
    const config = {
      NODE_ENV: 'development',
      DB_PASSWORD: 'password',
      JWT_SECRET: '0123456789abcdef',
    };

    expect(validateEnv(config)).toBe(config);
  });

  it('skips validation in the test environment', () => {
    delete process.env.JEST_WORKER_ID;
    expect(validateEnv({ NODE_ENV: 'test' })).toEqual({ NODE_ENV: 'test' });
  });

  it('skips validation when running in a Jest worker', () => {
    process.env.JEST_WORKER_ID = '1';
    const config = { NODE_ENV: 'development' };

    expect(validateEnv(config)).toBe(config);
  });
});
