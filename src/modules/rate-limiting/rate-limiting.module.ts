import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import {
  ThrottlerGuard,
  ThrottlerModule,
  minutes,
} from '@nestjs/throttler';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const nodeEnv = config.get<string>('NODE_ENV');

        const k6TestMode =
          config.get<string>('K6_TEST_MODE') === 'true' &&
          (nodeEnv === 'development' || nodeEnv === 'test');

        return {
          throttlers: [
            {
              ttl: minutes(1),
              limit: k6TestMode ? 25000 : 100,
            },
          ],
        };
      },
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class RateLimitingModule {}