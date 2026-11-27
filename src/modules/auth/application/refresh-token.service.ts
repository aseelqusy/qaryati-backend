
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { RefreshTokenHasher } from '../infrastructure/refresh-token-hasher';

import type { RefreshTokenRepositoryPort } from '../domain/ports/refresh-token-repository.port';

@Injectable()
export class RefreshTokenService {
  constructor(
    private readonly repository: RefreshTokenRepositoryPort,
    private readonly hasher: RefreshTokenHasher,
  ) {}

  async issue(userId: string): Promise<string> {
    const refreshToken = this.hasher.generateToken();
    const tokenHash = this.hasher.hash(refreshToken);

    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    );

    await this.repository.create(
      userId,
      tokenHash,
      expiresAt,
    );

    return refreshToken;
  }

  async rotate(oldRefreshToken: string): Promise<string> {
    if (!oldRefreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = this.hasher.hash(oldRefreshToken);

    const storedToken =
      await this.repository.findByTokenHash(tokenHash);

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (storedToken.revokedAt !== null) {
      throw new UnauthorizedException('Refresh token revoked');
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    if (
      !this.hasher.verify(
        oldRefreshToken,
        storedToken.tokenHash,
      )
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const newRefreshToken = this.hasher.generateToken();
    const newTokenHash = this.hasher.hash(newRefreshToken);

    const newExpiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    );

    const rotated = await this.repository.rotateAtomically(
      storedToken.id,
      storedToken.userId,
      newTokenHash,
      newExpiresAt,
    );

    if (!rotated) {
      throw new UnauthorizedException(
        'Refresh token already used or expired',
      );
    }

    return newRefreshToken;
  }

  async revoke(refreshToken: string): Promise<void> {
    if (!refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = this.hasher.hash(refreshToken);

    const storedToken =
      await this.repository.findByTokenHash(tokenHash);

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (
      !this.hasher.verify(
        refreshToken,
        storedToken.tokenHash,
      )
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (storedToken.revokedAt !== null) {
      throw new UnauthorizedException('Refresh token revoked');
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    const revoked = await this.repository.revoke(
      storedToken.id,
    );

    if (!revoked) {
      throw new UnauthorizedException(
        'Refresh token already used',
      );
    }
  }
}
