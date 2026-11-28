import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { DataSource } from 'typeorm';

if (existsSync('.env')) {
  loadEnvFile('.env');
}

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  username:
    process.env.DB_USERNAME ||
    process.env.DB_USER ||
    'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'qaryati_db',
  entities: [
    'src/modules/**/*.entity.ts',
    'src/modules/**/*.orm-entity.ts',
    'src/history/entities/*.entity.ts',
    'src/heritage/entities/*.entity.ts',
  ],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});