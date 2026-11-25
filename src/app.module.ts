import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HeritageModule } from './heritage/heritage.module';
import { HistoryModule } from './history/history.module';
import { SourcesModule } from './modules/sources/sources.module';
import { VillagesModule } from './modules/villages/villages.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: process.env.DB_PASSWORD ?? 'secretpassword',
      database: 'qaryati_db',
      autoLoadEntities: true,
      synchronize: false,
    }),
    VillagesModule,
    SourcesModule,
    HistoryModule,
    HeritageModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}