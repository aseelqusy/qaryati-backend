
import type { UserRepositoryPort } from '../domain/ports/user-repository.port';
import type { PasswordHasherPort } from '../domain/ports/password-hasher.port';
import type { TokenIssuerPort } from '../domain/ports/token-issuer.port';

import { RefreshTokenService } from './refresh-token.service';

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
}

export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
    private readonly tokenIssuer: TokenIssuerPort,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async execute(
    email: string,
    password: string,
  ): Promise<LoginResult> {
    const user = await this.userRepository.findByEmail(email);

    if (user === null || !user.isActive) {
      throw new Error('Invalid credentials');
    }

    const isPasswordValid = await this.passwordHasher.verify(
      user.passwordHash,
      password,
    );

    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    const accessToken = await this.tokenIssuer.issueAccessToken(
      user.id,
      user.role,
    );

    const refreshToken = await this.refreshTokenService.issue(
      user.id,
    );

    return {
      accessToken,
      refreshToken,
    };
  }
}
