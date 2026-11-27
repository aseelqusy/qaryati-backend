
import { UnauthorizedException } from '@nestjs/common';

import { RefreshTokenService } from '../application/refresh-token.service';
import { RefreshTokenHasher } from '../infrastructure/refresh-token-hasher';

import type {
  RefreshTokenRepositoryPort,
  RefreshTokenRecord,
} from '../domain/ports/refresh-token-repository.port';

describe('RefreshTokenService', () => {
  let service: RefreshTokenService;
  let repository: jest.Mocked<RefreshTokenRepositoryPort>;
  let hasher: RefreshTokenHasher;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findByTokenHash: jest.fn(),
      revoke: jest.fn(),
      rotateAtomically: jest.fn(),
    };

    hasher = new RefreshTokenHasher();
    service = new RefreshTokenService(repository, hasher);
  });

  const setupStoredToken = (
    token: string,
    overrides: Partial<RefreshTokenRecord> = {},
  ): RefreshTokenRecord => ({
    id: 'refresh-token-123',
    userId: 'user-123',
    tokenHash: new RefreshTokenHasher().hash(token),
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    ...overrides,
  });

  // -----------------------------
  // Issue Tests
  // -----------------------------

  it('should generate and return a refresh token', async () => {
    const token = await service.issue('user-123');

    expect(token).toHaveLength(64);
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  it('should store the token hash, not the raw token', async () => {
    const token = await service.issue('user-123');

    const [userId, storedHash] =
      repository.create.mock.calls[0];

    expect(userId).toBe('user-123');
    expect(storedHash).toBe(hasher.hash(token));
    expect(storedHash).not.toBe(token);
  });

  it('should set expiration to approximately 7 days', async () => {
    const before = Date.now();

    await service.issue('user-123');

    const after = Date.now();

    const expiresAt =
      repository.create.mock.calls[0][2].getTime();

    const sevenDays = 7 * 24 * 60 * 60 * 1000;

    expect(expiresAt).toBeGreaterThanOrEqual(
      before + sevenDays,
    );

    expect(expiresAt).toBeLessThanOrEqual(
      after + sevenDays,
    );
  });

  // -----------------------------
  // Atomic Rotation Tests
  // -----------------------------

  it('should rotate a valid refresh token atomically', async () => {
    const oldToken = hasher.generateToken();
    const storedToken = setupStoredToken(oldToken);

    repository.findByTokenHash.mockResolvedValue(storedToken);
    repository.rotateAtomically.mockResolvedValue(true);

    const before = Date.now();
    const newToken = await service.rotate(oldToken);
    const after = Date.now();

    expect(newToken).toHaveLength(64);
    expect(newToken).not.toBe(oldToken);

    expect(repository.findByTokenHash).toHaveBeenCalledWith(
      hasher.hash(oldToken),
    );

    expect(repository.rotateAtomically).toHaveBeenCalledTimes(1);

    const [oldTokenId, userId, newTokenHash, expiresAt] =
      repository.rotateAtomically.mock.calls[0];

    expect(oldTokenId).toBe(storedToken.id);
    expect(userId).toBe(storedToken.userId);
    expect(newTokenHash).toBe(hasher.hash(newToken));

    const sevenDays = 7 * 24 * 60 * 60 * 1000;

    expect(expiresAt.getTime()).toBeGreaterThanOrEqual(
      before + sevenDays,
    );
    expect(expiresAt.getTime()).toBeLessThanOrEqual(
      after + sevenDays,
    );

    expect(repository.revoke).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject an empty refresh token', async () => {
    await expect(service.rotate('')).rejects.toThrow(
      UnauthorizedException,
    );

    expect(repository.rotateAtomically).not.toHaveBeenCalled();
  });

  it('should reject a refresh token not found in database', async () => {
    repository.findByTokenHash.mockResolvedValue(null);

    await expect(
      service.rotate(hasher.generateToken()),
    ).rejects.toThrow(UnauthorizedException);

    expect(repository.rotateAtomically).not.toHaveBeenCalled();
  });

  it('should reject a revoked refresh token', async () => {
    const oldToken = hasher.generateToken();

    repository.findByTokenHash.mockResolvedValue(
      setupStoredToken(oldToken, {
        revokedAt: new Date(),
      }),
    );

    await expect(
      service.rotate(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(repository.rotateAtomically).not.toHaveBeenCalled();
  });

  it('should reject an expired refresh token', async () => {
    const oldToken = hasher.generateToken();

    repository.findByTokenHash.mockResolvedValue(
      setupStoredToken(oldToken, {
        expiresAt: new Date(Date.now() - 60_000),
      }),
    );

    await expect(
      service.rotate(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(repository.rotateAtomically).not.toHaveBeenCalled();
  });

  it('should reject when atomic rotation returns false', async () => {
    const oldToken = hasher.generateToken();

    repository.findByTokenHash.mockResolvedValue(
      setupStoredToken(oldToken),
    );

    repository.rotateAtomically.mockResolvedValue(false);

    await expect(
      service.rotate(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(repository.rotateAtomically).toHaveBeenCalledTimes(1);
    expect(repository.revoke).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject a mismatched token hash', async () => {
    const oldToken = hasher.generateToken();
    const differentToken = hasher.generateToken();

    repository.findByTokenHash.mockResolvedValue(
      setupStoredToken(differentToken),
    );

    await expect(
      service.rotate(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(repository.rotateAtomically).not.toHaveBeenCalled();
  });

  // -----------------------------
  // Revocation Tests
  // -----------------------------

  it('should revoke a valid refresh token', async () => {
    const token = hasher.generateToken();

    repository.findByTokenHash.mockResolvedValue(
      setupStoredToken(token),
    );

    repository.revoke.mockResolvedValue(true);

    await expect(
      service.revoke(token),
    ).resolves.toBeUndefined();

    expect(repository.revoke).toHaveBeenCalledWith(
      'refresh-token-123',
    );
  });

  it('should reject an unknown refresh token', async () => {
    repository.findByTokenHash.mockResolvedValue(null);

    await expect(
      service.revoke(hasher.generateToken()),
    ).rejects.toThrow(UnauthorizedException);

    expect(repository.revoke).not.toHaveBeenCalled();
  });

  it('should reject an expired refresh token during revocation', async () => {
    const token = hasher.generateToken();

    repository.findByTokenHash.mockResolvedValue(
      setupStoredToken(token, {
        expiresAt: new Date(Date.now() - 60_000),
      }),
    );

    await expect(
      service.revoke(token),
    ).rejects.toThrow(UnauthorizedException);

    expect(repository.revoke).not.toHaveBeenCalled();
  });

  it('should reject an already revoked refresh token', async () => {
    const token = hasher.generateToken();

    repository.findByTokenHash.mockResolvedValue(
      setupStoredToken(token, {
        revokedAt: new Date(),
      }),
    );

    await expect(
      service.revoke(token),
    ).rejects.toThrow(UnauthorizedException);

    expect(repository.revoke).not.toHaveBeenCalled();
  });

  it('should reject when revocation fails', async () => {
    const token = hasher.generateToken();

    repository.findByTokenHash.mockResolvedValue(
      setupStoredToken(token),
    );

    repository.revoke.mockResolvedValue(false);

    await expect(
      service.revoke(token),
    ).rejects.toThrow(UnauthorizedException);
  });
});
