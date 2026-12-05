import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { DataSource } from 'typeorm';
import { join } from 'node:path';

if (existsSync('.env')) {
  loadEnvFile('.env');
}

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value || !value.trim()) {
    throw new Error(
      `Missing required environment variable: ${name}`,
    );
  }

  return value;
}

export const AppDataSource = new DataSource({
  type: 'postgres',

  host: process.env.DB_HOST || 'localhost',

  port: Number(process.env.DB_PORT) || 5432,

  username:
    process.env.DB_USERNAME ||
    process.env.DB_USER ||
    'postgres',

  password: requireEnv('DB_PASSWORD'),

  database: requireEnv('DB_NAME'),

  entities: [
    join(__dirname, '../modules/**/*.entity.{js,ts}'),
    join(__dirname, '../modules/**/*.orm-entity.{js,ts}'),
  ],

  migrations: [
    join(__dirname, 'migrations/*.{js,ts}'),
  ],

  synchronize: false,
});