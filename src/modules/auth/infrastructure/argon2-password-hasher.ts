import * as argon2 from 'argon2';

import type{PasswordHasherPort} from  '../domain/ports/password-hasher.port';

export class Argon2PasswordHasher implements PasswordHasherPort {

  async hash(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, {
      type: argon2.argon2id,
    });
  }

  async verify(
    passwordHash: string,
    plainPassword: string,
  ): Promise<boolean> {
    return argon2.verify(passwordHash, plainPassword);
  }
}
