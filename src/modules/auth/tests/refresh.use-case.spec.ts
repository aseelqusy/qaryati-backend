
import { UnauthorizedException } from '@nestjs/common';

import { RefreshUseCase } from '../application/refresh.use-case';
import { RefreshTokenService } from '../application/refresh-token.service';
import { RefreshTokenHasher } from '../infrastructure/refresh-token-hasher';

import type { UserRepositoryPort } from '../domain/ports/user-repository.port';
import type { TokenIssuerPort } from '../domain/ports/token-issuer.port';
import type {
  RefreshTokenRepositoryPort,
  RefreshTokenRecord,
} from '../domain/ports/refresh-token-repository.port';

describe('RefreshUseCase', () => {
  let useCase: RefreshUseCase;
  let userRepository: jest.Mocked<UserRepositoryPort>;
  let tokenIssuer: jest.Mocked<TokenIssuerPort>;
  let refreshRepository: jest.Mocked<RefreshTokenRepositoryPort>;
  let hasher: RefreshTokenHasher;
  let refreshService: jest.Mocked<
    Pick<RefreshTokenService, 'rotate'>
  >;

  let oldToken: string;
  let storedToken: RefreshTokenRecord;

  beforeEach(() => {
    hasher = new RefreshTokenHasher();
    oldToken = hasher.generateToken();

    storedToken = {
      id: 'refresh-1',
      userId: 'user-1',
      tokenHash: hasher.hash(oldToken),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    };

    userRepository = {
      findByEmail: jest.fn(),
      findById: jest.fn().mockResolvedValue({
        id: 'user-1',
        email: 'sara@example.com',
        passwordHash: 'stored-hash',
        role: 'editor',
        isActive: true,
      }),
    };

    tokenIssuer = {
      issueAccessToken: jest.fn().mockResolvedValue(
        'new-access-token',
      ),
    };

    refreshRepository = {
      create: jest.fn(),
      findByTokenHash: jest.fn().mockResolvedValue(storedToken),
      revoke: jest.fn(),
      rotateAtomically: jest.fn(),
    };

    refreshService = {
      rotate: jest.fn().mockResolvedValue('new-refresh-token'),
    };

    useCase = new RefreshUseCase(
      userRepository,
      tokenIssuer,
      refreshRepository,
      hasher,
      refreshService as unknown as RefreshTokenService,
    );
  });

  it('should return new access and refresh tokens for valid user', async () => {
    const result = await useCase.execute(oldToken);

    expect(result).toEqual({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });

    expect(userRepository.findById).toHaveBeenCalledWith(
      'user-1',
    );

    expect(tokenIssuer.issueAccessToken).toHaveBeenCalledWith(
      'user-1',
      'editor',
    );

    expect(refreshService.rotate).toHaveBeenCalledWith(
      oldToken,
    );
  });

  it('should reject an empty refresh token', async () => {
    await expect(
      useCase.execute(''),
    ).rejects.toThrow(UnauthorizedException);

    expect(refreshService.rotate).not.toHaveBeenCalled();
  });

  it('should reject an unknown refresh token', async () => {
    refreshRepository.findByTokenHash.mockResolvedValue(null);

    await expect(
      useCase.execute(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(refreshService.rotate).not.toHaveBeenCalled();
  });

  it('should reject a revoked refresh token', async () => {
    refreshRepository.findByTokenHash.mockResolvedValue({
      ...storedToken,
      revokedAt: new Date(),
    });

    await expect(
      useCase.execute(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(refreshService.rotate).not.toHaveBeenCalled();
  });

  it('should reject an expired refresh token', async () => {
    refreshRepository.findByTokenHash.mockResolvedValue({
      ...storedToken,
      expiresAt: new Date(Date.now() - 60_000),
    });

    await expect(
      useCase.execute(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(refreshService.rotate).not.toHaveBeenCalled();
  });

  it('should reject when user does not exist', async () => {
    userRepository.findById.mockResolvedValue(null);

    await expect(
      useCase.execute(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(tokenIssuer.issueAccessToken).not.toHaveBeenCalled();
    expect(refreshService.rotate).not.toHaveBeenCalled();
  });

  it('should reject an inactive user', async () => {
    userRepository.findById.mockResolvedValue({
      id: 'user-1',
      email: 'sara@example.com',
      passwordHash: 'stored-hash',
      role: 'editor',
      isActive: false,
    });

    await expect(
      useCase.execute(oldToken),
    ).rejects.toThrow(UnauthorizedException);

    expect(tokenIssuer.issueAccessToken).not.toHaveBeenCalled();
    expect(refreshService.rotate).not.toHaveBeenCalled();
  });

  it('should reject when atomic rotation fails', async () => {
    refreshService.rotate.mockRejectedValue(
      new UnauthorizedException('Refresh token already used'),
    );

    await expect(
      useCase.execute(oldToken),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should issue access token using the current user role', async () => {
    userRepository.findById.mockResolvedValue({
      id: 'user-1',
      email: 'sara@example.com',
      passwordHash: 'stored-hash',
      role: 'verifier',
      isActive: true,
    });

    await useCase.execute(oldToken);

    expect(tokenIssuer.issueAccessToken).toHaveBeenCalledWith(
      'user-1',
      'verifier',
    );
  });
});
