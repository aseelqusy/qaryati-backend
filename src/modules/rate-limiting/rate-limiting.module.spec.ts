import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule, ConfigService } from '@nestjs/config';import { getOptionsToken, minutes } from '@nestjs/throttler';
import { RateLimitingModule } from './rate-limiting.module';

describe('RateLimitingModule', () => {
  let moduleRef: TestingModule;

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it.each([
    ['production', 'true', 100],
    ['production', 'false', 100],
    ['development', 'true', 25000],
    ['development', 'false', 100],
    ['test', 'true', 25000],
    [undefined, 'true', 100],
    ['development', undefined, 100],
    ['development', 'invalid', 100],
  ])(
    'NODE_ENV=%s, K6_TEST_MODE=%s -> limit=%i',
    async (nodeEnv, k6Mode, expectedLimit) => {
      const config: Record<string, string | undefined> = {
        NODE_ENV: nodeEnv,
        K6_TEST_MODE: k6Mode,
      };

      moduleRef = await Test.createTestingModule({
        imports: [
  ConfigModule.forRoot({
    isGlobal: true,
    ignoreEnvFile: true,
  }),
  RateLimitingModule,
],
      })
        .overrideProvider(ConfigService)
        .useValue({
          get: (key: string) => config[key],
        })
        .compile();

      const options = moduleRef.get(getOptionsToken());

      expect(options.throttlers[0].limit).toBe(expectedLimit);
      expect(options.throttlers[0].ttl).toBe(minutes(1));
    },
  );
});