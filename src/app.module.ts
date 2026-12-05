
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from './common/cache/cache.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { HealthModule } from './modules/health/health.module';
import { VillagesModule } from './modules/villages/villages.module';
import { SourcesModule } from './modules/sources/sources.module';
import { PopulationModule } from './modules/population/population.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { LoggingModule } from './modules/logging/logging.module';
import { RateLimitingModule } from './modules/rate-limiting/rate-limiting.module';
import { EconomyModule } from './modules/economy/economy.module';
import { HistoryModule } from './modules/history/history.module';
import { HeritageModule } from './modules/heritage/heritage.module';
import { GeocodingModule } from './modules/geocoding/geocoding.module';
import { validateEnv } from './common/config/env.validation';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
CacheModule,
    
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres' as const,

        host: configService.get<string>('DB_HOST') || 'localhost',

        port: Number(configService.get<string>('DB_PORT')) || 5432,

        username:
          configService.get<string>('DB_USERNAME') ||
          configService.get<string>('DB_USER') ||
          'postgres',

        password: configService.getOrThrow<string>('DB_PASSWORD'),

        database: configService.get<string>('DB_NAME') || 'qaryati_db',

        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    HealthModule,
    VillagesModule,
    SourcesModule,
    PopulationModule,
    AuthModule,
    UsersModule,
    LoggingModule,
    RateLimitingModule,
    EconomyModule,
    HistoryModule,
    HeritageModule,
    GeocodingModule,
  ],

  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
