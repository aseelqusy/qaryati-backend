export interface PasswordHasherPort {

  // To hash the plain password
  hash(plainPassword: string): Promise<string>;

  // To verify if the  password matches  hash
  verify(
    passwordHash: string,
    plainPassword: string,
  ): Promise<boolean>;

}
