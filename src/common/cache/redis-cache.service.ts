import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisCacheService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheService.name);
  private readonly client: Redis | null;
  private readonly enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    this.enabled =
      (this.configService.get<string>('CACHE_ENABLED') ?? 'true') !== 'false';

    if (!this.enabled) {
      this.client = null;
      return;
    }

    const host = this.configService.get<string>('REDIS_HOST') || 'localhost';
    const port = Number(this.configService.get<string>('REDIS_PORT')) || 6379;
    const password =
      this.configService.get<string>('REDIS_PASSWORD') || undefined;

    this.client = new Redis({
      host,
      port,
      password,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: (times) => Math.min(times * 200, 3000),
    });

    this.client.on('error', (err) => {
      this.logger.warn(`Redis error (falling back to DB): ${err.message}`);
    });
  }

  private isReady(): boolean {
    return this.enabled && this.client !== null && this.client.status === 'ready';
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.isReady()) return null;
    try {
      const raw = await this.client!.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch (err) {
      this.logger.warn(
        `Cache GET failed for ${key}: ${(err as Error).message}`,
      );
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    if (!this.isReady()) return;
    try {
      await this.client!.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (err) {
      this.logger.warn(
        `Cache SET failed for ${key}: ${(err as Error).message}`,
      );
    }
  }

  async del(key: string): Promise<void> {
    if (!this.isReady()) return;
    try {
      await this.client!.del(key);
    } catch (err) {
      this.logger.warn(
        `Cache DEL failed for ${key}: ${(err as Error).message}`,
      );
    }
  }

  async getNamespaceVersion(namespace: string): Promise<string> {
    if (!this.isReady()) return '0';
    try {
      const version = await this.client!.get(`${namespace}:version`);
      return version ?? '0';
    } catch (err) {
      this.logger.warn(
        `Cache version GET failed for ${namespace}: ${(err as Error).message}`,
      );
      return '0';
    }
  }

  async bumpNamespaceVersion(namespace: string): Promise<void> {
    if (!this.isReady()) return;
    try {
      await this.client!.incr(`${namespace}:version`);
    } catch (err) {
      this.logger.warn(
        `Cache version INCR failed for ${namespace}: ${(err as Error).message}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.quit().catch(() => {
        this.client?.disconnect();
      });
    }
  }
}