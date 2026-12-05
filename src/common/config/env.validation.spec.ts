import { validateEnv } from './env.validation';

describe('Environment Validation', () => {
  const validConfig = {
    DB_PASSWORD: 'test-database-password',
    DB_NAME: 'qaryati_test_db',
    JWT_SECRET: 'a'.repeat(64),
    NODE_ENV: 'test',
    PORT: '3000',
    DB_PORT: '5432',
    K6_TEST_MODE: 'false',
  };

  it('should accept valid environment configuration', () => {
    expect(validateEnv(validConfig)).toEqual(validConfig);
  });

  it.each([
    'DB_PASSWORD',
    'DB_NAME',
    'JWT_SECRET',
  ])('should reject missing %s', (name) => {
    const config: Record<string, unknown> = {
      ...validConfig,
    };

    delete config[name];

    expect(() => validateEnv(config)).toThrow(
      `${name} is required`,
    );
  });

  it.each([
    'DB_PASSWORD',
    'DB_NAME',
    'JWT_SECRET',
  ])('should reject empty %s', (name) => {
    expect(() =>
      validateEnv({
        ...validConfig,
        [name]: '   ',
      }),
    ).toThrow(`${name} is required`);
  });

  it('should reject a short JWT secret', () => {
    expect(() =>
      validateEnv({
        ...validConfig,
        JWT_SECRET: 'short-secret',
      }),
    ).toThrow(
      'JWT_SECRET must be at least 32 bytes',
    );
  });

  it.each([
    '0',
    '-1',
    '65536',
    'invalid',
    '3000.5',
  ])('should reject invalid PORT: %s', (port) => {
    expect(() =>
      validateEnv({
        ...validConfig,
        PORT: port,
      }),
    ).toThrow(
      'PORT must be an integer between 1 and 65535',
    );
  });

  it.each([
    '0',
    '-1',
    '65536',
    'invalid',
    '5432.5',
  ])('should reject invalid DB_PORT: %s', (port) => {
    expect(() =>
      validateEnv({
        ...validConfig,
        DB_PORT: port,
      }),
    ).toThrow(
      'DB_PORT must be an integer between 1 and 65535',
    );
  });

  it('should reject an invalid NODE_ENV', () => {
    expect(() =>
      validateEnv({
        ...validConfig,
        NODE_ENV: 'invalid',
      }),
    ).toThrow(
      'NODE_ENV must be development, test, or production',
    );
  });

  it('should reject an invalid K6_TEST_MODE', () => {
    expect(() =>
      validateEnv({
        ...validConfig,
        K6_TEST_MODE: 'yes',
      }),
    ).toThrow(
      'K6_TEST_MODE must be true or false',
    );
  });

  it.each([
    'development',
    'test',
    'production',
  ])('should accept NODE_ENV: %s', (nodeEnv) => {
    expect(() =>
      validateEnv({
        ...validConfig,
        NODE_ENV: nodeEnv,
      }),
    ).not.toThrow();
  });

  it.each([
    'true',
    'false',
  ])('should accept K6_TEST_MODE: %s', (mode) => {
    expect(() =>
      validateEnv({
        ...validConfig,
        K6_TEST_MODE: mode,
      }),
    ).not.toThrow();
  });

  it('should not expose secret values in error messages', () => {
    const secret = 'private-test-secret';

    expect(() =>
      validateEnv({
        ...validConfig,
        JWT_SECRET: secret,
      }),
    ).toThrow(
      'JWT_SECRET must be at least 32 bytes',
    );

    expect(() =>
      validateEnv({
        ...validConfig,
        JWT_SECRET: secret,
      }),
    ).not.toThrow(secret);
  });
});