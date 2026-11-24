import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { VillagesModule } from './villages/villages.module';
import { HistoryModule } from './history/history.module';
import { HeritageModule } from './heritage/heritage.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'secretpassword',
      database: 'qaryati_db',
      autoLoadEntities: true,
      synchronize: false, // Development mode schema sync
    }),
    VillagesModule,
    HistoryModule,
    HeritageModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}