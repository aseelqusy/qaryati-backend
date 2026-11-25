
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

  // Support both naming conventions.
  username:
    process.env.DB_USERNAME ||
    process.env.DB_USER ||
    'postgres',

  // Preserve the main branch's existing fallback.
  password: process.env.DB_PASSWORD || 'secretpassword',

  database: process.env.DB_NAME || 'qaryati_db',

  entities: ['src/**/*.entity.ts'],
  migrations: ['src/database/migrations/*.ts'],

  synchronize: false,
});
