
export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface RefreshTokenRepositoryPort {
  create(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<RefreshTokenRecord>;

  findByTokenHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null>;

  revoke(id: string): Promise<boolean>;

  rotateAtomically(
    oldTokenId: string,
    userId: string,
    newTokenHash: string,
    newExpiresAt: Date,
  ): Promise<boolean>;
}
