
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { VillagesModule } from './villages/villages.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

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

        password:
          configService.get<string>('DB_PASSWORD') ||
          'secretpassword',

        database:
          configService.get<string>('DB_NAME') ||
          'qaryati_db',

        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    VillagesModule,
    AuthModule,
    UsersModule,
  ],

  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
