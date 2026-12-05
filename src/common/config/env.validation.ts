export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const errors: string[] = [];

  // Required environment variables
  const requiredVariables = [
    'DB_PASSWORD',
    'DB_NAME',
    'JWT_SECRET',
  ];

  for (const name of requiredVariables) {
    const value = config[name];

    if (typeof value !== 'string' || !value.trim()) {
      errors.push(`${name} is required`);
    }
  }

  // JWT secret minimum length
  const jwtSecret = config.JWT_SECRET;

  if (
    typeof jwtSecret === 'string' &&
    Buffer.byteLength(jwtSecret, 'utf8') < 32
  ) {
    errors.push('JWT_SECRET must be at least 32 bytes');
  }

  // Validate application and database ports
  for (const name of ['PORT', 'DB_PORT']) {
    const value = config[name];

    if (value !== undefined) {
      const port = Number(value);

      if (
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535
      ) {
        errors.push(
          `${name} must be an integer between 1 and 65535`,
        );
      }
    }
  }

  // Validate runtime environment
  const nodeEnv = config.NODE_ENV;

  if (
    nodeEnv !== undefined &&
    !['development', 'test', 'production'].includes(
      String(nodeEnv),
    )
  ) {
    errors.push(
      'NODE_ENV must be development, test, or production',
    );
  }

  // Validate performance testing flag
  const k6TestMode = config.K6_TEST_MODE;

  if (
    k6TestMode !== undefined &&
    !['true', 'false'].includes(String(k6TestMode))
  ) {
    errors.push('K6_TEST_MODE must be true or false');
  }

  // Reject invalid configuration
  if (errors.length > 0) {
    throw new Error(
      `Environment validation failed:\n${errors.join('\n')}`,
    );
  }

  return config;
}