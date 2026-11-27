
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  IsNull,
  MoreThan,
} from 'typeorm';

import { RefreshTokenEntity } from '../entities/refresh-token.entity';

import type {
  RefreshTokenRecord,
  RefreshTokenRepositoryPort,
} from '../domain/ports/refresh-token-repository.port';

@Injectable()
export class TypeOrmRefreshTokenRepository
  implements RefreshTokenRepositoryPort
{
  constructor(
    @InjectRepository(RefreshTokenEntity)
    private readonly repository: Repository<RefreshTokenEntity>,
  ) {}

  async create(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<RefreshTokenRecord> {
    const token = this.repository.create({
      userId,
      tokenHash,
      expiresAt,
      revokedAt: null,
    });

    return this.repository.save(token);
  }

  async findByTokenHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null> {
    return this.repository.findOne({
      where: { tokenHash },
    });
  }

  async revoke(id: string): Promise<boolean> {
    const result = await this.repository.update(
      {
        id,
        revokedAt: IsNull(),
      },
      {
        revokedAt: new Date(),
      },
    );

    return result.affected === 1;
  }

  async rotateAtomically(
    oldTokenId: string,
    userId: string,
    newTokenHash: string,
    newExpiresAt: Date,
  ): Promise<boolean> {
    return this.repository.manager.transaction(
      async (manager): Promise<boolean> => {
        const result = await manager.update(
          RefreshTokenEntity,
          {
            id: oldTokenId,
            userId,
            revokedAt: IsNull(),
            expiresAt: MoreThan(new Date()),
          },
          {
            revokedAt: new Date(),
          },
        );

        if (result.affected !== 1) {
          return false;
        }

        const newToken = manager.create(
          RefreshTokenEntity,
          {
            userId,
            tokenHash: newTokenHash,
            expiresAt: newExpiresAt,
            revokedAt: null,
          },
        );

        await manager.save(
          RefreshTokenEntity,
          newToken,
        );

        return true;
      },
    );
  }
}
