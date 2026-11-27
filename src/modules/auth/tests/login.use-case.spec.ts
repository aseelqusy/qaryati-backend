
import { LoginUseCase } from '../application/login.use-case';
import { RefreshTokenService } from '../application/refresh-token.service';

import type { UserRepositoryPort } from '../domain/ports/user-repository.port';
import type { PasswordHasherPort } from '../domain/ports/password-hasher.port';
import type { TokenIssuerPort } from '../domain/ports/token-issuer.port';

describe('LoginUseCase', () => {
  let userRepository: jest.Mocked<UserRepositoryPort>;
  let passwordHasher: jest.Mocked<PasswordHasherPort>;
  let tokenIssuer: jest.Mocked<TokenIssuerPort>;
  let refreshTokenService: jest.Mocked<
    Pick<RefreshTokenService, 'issue'>
  >;
  let loginUseCase: LoginUseCase;

  beforeEach(() => {
    userRepository = {
  findByEmail: jest.fn(),
  findById: jest.fn(),
};

    passwordHasher = {
      hash: jest.fn(),
      verify: jest.fn(),
    };

    tokenIssuer = {
      issueAccessToken: jest.fn(),
    };

    refreshTokenService = {
      issue: jest.fn(),
    };

    loginUseCase = new LoginUseCase(
      userRepository,
      passwordHasher,
      tokenIssuer,
refreshTokenService as unknown as RefreshTokenService,    );
  });

  it('should reject login when email does not exist', async () => {
    userRepository.findByEmail.mockResolvedValue(null);

    await expect(
      loginUseCase.execute('unknown@example.com', 'password123'),
    ).rejects.toThrow('Invalid credentials');

    expect(passwordHasher.verify).not.toHaveBeenCalled();
    expect(tokenIssuer.issueAccessToken).not.toHaveBeenCalled();
    expect(refreshTokenService.issue).not.toHaveBeenCalled();
  });

  it('should reject login when password is incorrect', async () => {
    userRepository.findByEmail.mockResolvedValue({
      id: 'user-1',
      email: 'sara@example.com',
      passwordHash: 'stored-hash',
      role: 'editor',
      isActive: true,
    });

    passwordHasher.verify.mockResolvedValue(false);

    await expect(
      loginUseCase.execute('sara@example.com', 'wrongPassword'),
    ).rejects.toThrow('Invalid credentials');

    expect(passwordHasher.verify).toHaveBeenCalledWith(
      'stored-hash',
      'wrongPassword',
    );

    expect(tokenIssuer.issueAccessToken).not.toHaveBeenCalled();
    expect(refreshTokenService.issue).not.toHaveBeenCalled();
  });

  it('should reject login when user inactive', async () => {
    userRepository.findByEmail.mockResolvedValue({
      id: 'user-1',
      email: 'sara@example.com',
      passwordHash: 'stored-hash',
      role: 'editor',
      isActive: false,
    });

    await expect(
      loginUseCase.execute('sara@example.com', 'password123'),
    ).rejects.toThrow('Invalid credentials');

    expect(passwordHasher.verify).not.toHaveBeenCalled();
    expect(tokenIssuer.issueAccessToken).not.toHaveBeenCalled();
    expect(refreshTokenService.issue).not.toHaveBeenCalled();
  });

  it('should return access and refresh tokens when login succeeds', async () => {
    userRepository.findByEmail.mockResolvedValue({
      id: 'user-1',
      email: 'sara@example.com',
      passwordHash: 'stored-hash',
      role: 'editor',
      isActive: true,
    });

    passwordHasher.verify.mockResolvedValue(true);

    tokenIssuer.issueAccessToken.mockResolvedValue(
      'mock-access-token',
    );

    refreshTokenService.issue.mockResolvedValue(
      'mock-refresh-token',
    );

    const result = await loginUseCase.execute(
      'sara@example.com',
      'correctPassword',
    );

    expect(result).toEqual({
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
    });

    expect(passwordHasher.verify).toHaveBeenCalledWith(
      'stored-hash',
      'correctPassword',
    );

    expect(tokenIssuer.issueAccessToken).toHaveBeenCalledWith(
      'user-1',
      'editor',
    );

    expect(refreshTokenService.issue).toHaveBeenCalledWith(
      'user-1',
    );
  });
});
