
import {
  randomBytes,
  createHash,
  timingSafeEqual,
} from 'node:crypto';

export class RefreshTokenHasher {
  generateToken(): string {
    return randomBytes(32).toString('hex');
  }

  hash(token: string): string {
    return createHash('sha256')
      .update(token, 'utf8')
      .digest('hex');
  }

  verify(token: string, storedHash: string): boolean {
    const candidateHash = Buffer.from(this.hash(token), 'hex');
    const expectedHash = Buffer.from(storedHash, 'hex');

    if (candidateHash.length !== expectedHash.length) {
      return false;
    }

    return timingSafeEqual(candidateHash, expectedHash);
  }
}
