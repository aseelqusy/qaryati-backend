
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { RefreshTokenService } from './refresh-token.service';
import { RefreshTokenHasher } from '../infrastructure/refresh-token-hasher';

import type { UserRepositoryPort } from '../domain/ports/user-repository.port';
import type { TokenIssuerPort } from '../domain/ports/token-issuer.port';
import type { RefreshTokenRepositoryPort } from '../domain/ports/refresh-token-repository.port';

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class RefreshUseCase {
  constructor(
    private readonly userRepository: UserRepositoryPort,
    private readonly tokenIssuer: TokenIssuerPort,
    private readonly refreshTokenRepository: RefreshTokenRepositoryPort,
    private readonly refreshTokenHasher: RefreshTokenHasher,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async execute(refreshToken: string): Promise<RefreshResult> {
    if (!refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash =
      this.refreshTokenHasher.hash(refreshToken);

    const storedToken =
      await this.refreshTokenRepository.findByTokenHash(
        tokenHash,
      );

    if (
      !storedToken ||
      storedToken.revokedAt !== null ||
      storedToken.expiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (
      !this.refreshTokenHasher.verify(
        refreshToken,
        storedToken.tokenHash,
      )
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userRepository.findById(
      storedToken.userId,
    );

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const accessToken =
      await this.tokenIssuer.issueAccessToken(
        user.id,
        user.role,
      );

    const newRefreshToken =
      await this.refreshTokenService.rotate(refreshToken);

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }
}
