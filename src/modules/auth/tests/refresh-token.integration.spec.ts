
import { randomUUID, createHash } from 'node:crypto';
import 'dotenv/config';
import { AppDataSource } from '../../../database/data-source';
import { UserEntity } from '../../users/entities/user.entity';
import { RefreshTokenEntity } from '../entities/refresh-token.entity';
import { TypeOrmRefreshTokenRepository } from '../infrastructure/typeorm-refresh-token.repository';

describe('Refresh Token Atomic Rotation - PostgreSQL Integration', () => {
  let repository: TypeOrmRefreshTokenRepository;
  let testUserId: string;
  let oldTokenId: string;

  const hash = (value: string): string =>
    createHash('sha256')
      .update(value)
      .digest('hex');

  beforeAll(async () => {
    await AppDataSource.initialize();

    repository = new TypeOrmRefreshTokenRepository(
      AppDataSource.getRepository(RefreshTokenEntity),
    );
  });

  beforeEach(async () => {
    const userRepository =
      AppDataSource.getRepository(UserEntity);

    const user = userRepository.create({
      email: `refresh-test-${randomUUID()}@qaryati.local`,
      passwordHash: 'integration-test-only',
      role: 'viewer',
      isActive: true,
    });

    const savedUser = await userRepository.save(user);
    testUserId = savedUser.id;

    const tokenRepository =
      AppDataSource.getRepository(RefreshTokenEntity);

    const oldToken = tokenRepository.create({
      userId: testUserId,
      tokenHash: hash(randomUUID()),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });

    const savedToken =
      await tokenRepository.save(oldToken);

    oldTokenId = savedToken.id;
  });

  afterEach(async () => {
    if (testUserId) {
      // Refresh tokens are deleted by ON DELETE CASCADE.
      await AppDataSource.getRepository(UserEntity).delete({
        id: testUserId,
      });
    }

    testUserId = '';
    oldTokenId = '';
  });

  afterAll(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  it('should revoke old token and create new token in one transaction', async () => {
    const newHash = hash(randomUUID());

    const result = await repository.rotateAtomically(
      oldTokenId,
      testUserId,
      newHash,
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    );

    expect(result).toBe(true);

    const tokenRepository =
      AppDataSource.getRepository(RefreshTokenEntity);

    const oldToken = await tokenRepository.findOneByOrFail({
      id: oldTokenId,
    });

    const newToken = await tokenRepository.findOneByOrFail({
      tokenHash: newHash,
    });

    expect(oldToken.revokedAt).not.toBeNull();
    expect(newToken.revokedAt).toBeNull();
    expect(newToken.userId).toBe(testUserId);
  });

  it('should prevent reusing the old refresh token', async () => {
    const firstResult = await repository.rotateAtomically(
      oldTokenId,
      testUserId,
      hash(randomUUID()),
      new Date(Date.now() + 60_000),
    );

    expect(firstResult).toBe(true);

    const secondHash = hash(randomUUID());

    const secondResult = await repository.rotateAtomically(
      oldTokenId,
      testUserId,
      secondHash,
      new Date(Date.now() + 60_000),
    );

    expect(secondResult).toBe(false);

    const duplicateToken =
      await AppDataSource.getRepository(
        RefreshTokenEntity,
      ).findOneBy({
        tokenHash: secondHash,
      });

    expect(duplicateToken).toBeNull();
  });

  it('should rollback revocation if creating the new token fails', async () => {
    // NULL violates token_hash NOT NULL in PostgreSQL.
    const invalidHash = null as unknown as string;

    await expect(
      repository.rotateAtomically(
        oldTokenId,
        testUserId,
        invalidHash,
        new Date(Date.now() + 60_000),
      ),
    ).rejects.toThrow();

    const oldToken =
      await AppDataSource.getRepository(
        RefreshTokenEntity,
      ).findOneByOrFail({
        id: oldTokenId,
      });

    // The old token must remain usable after rollback.
    expect(oldToken.revokedAt).toBeNull();
  });
});
