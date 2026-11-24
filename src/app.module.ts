import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { VillagesModule } from './modules/villages/villages.module';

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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}