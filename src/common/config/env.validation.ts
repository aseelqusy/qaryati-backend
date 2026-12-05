export function validateEnv<T extends Record<string, unknown>>(config: T): T {
  if (config.NODE_ENV === 'test' || process.env.JEST_WORKER_ID) {
    return config;
  }

  if (typeof config.DB_PASSWORD !== 'string' || config.DB_PASSWORD.length === 0) {
    throw new Error('DB_PASSWORD is required and must not be empty.');
  }

  if (typeof config.JWT_SECRET !== 'string' || config.JWT_SECRET.length === 0) {
    throw new Error('JWT_SECRET is required and must not be empty.');
  }

  if (config.JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long.');
  }

  return config;
}
