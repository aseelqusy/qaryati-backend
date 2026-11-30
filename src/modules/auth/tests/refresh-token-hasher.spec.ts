
import { RefreshTokenHasher } from '../infrastructure/refresh-token-hasher';

describe('RefreshTokenHasher', () => {
  const hasher = new RefreshTokenHasher();

  it('should generate unique random tokens', () => {
    const token1 = hasher.generateToken();
    const token2 = hasher.generateToken();

    expect(token1).toHaveLength(64);
    expect(token2).toHaveLength(64);
    expect(token1).not.toBe(token2);
  });

  it('should hash tokens without storing plaintext', () => {
    const token = hasher.generateToken();
    const hash = hasher.hash(token);

    expect(hash).toHaveLength(64);
    expect(hash).not.toBe(token);
  });

  it('should verify a valid token', () => {
    const token = hasher.generateToken();
    const hash = hasher.hash(token);

    expect(hasher.verify(token, hash)).toBe(true);
  });

  it('should reject an invalid token', () => {
    const token = hasher.generateToken();
    const hash = hasher.hash(token);

    expect(hasher.verify('invalid-token', hash)).toBe(false);
  });
});
