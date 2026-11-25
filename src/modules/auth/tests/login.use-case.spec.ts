import { LoginUseCase } from '../application/login.use-case';
import type { UserRepositoryPort } from '../domain/ports/user-repository.port';
import type { PasswordHasherPort } from '../domain/ports/password-hasher.port';
import type { TokenIssuerPort } from '../domain/ports/token-issuer.port';


describe('LoginUseCase', () => {
it('should reject login when email does not exist', async () => {
    const userRepository: UserRepositoryPort={
        findByEmail: jest.fn().mockResolvedValue(null),
    };

    const PasswordHasher: PasswordHasherPort = {
        hash: jest.fn(),
        verify: jest.fn(),
    };

    const TokenIssuer: TokenIssuerPort ={
        issueAccessToken: jest.fn(),
    };

    const loginUseCase = new LoginUseCase(
        userRepository,
      PasswordHasher,
      TokenIssuer,

    );

    await expect(
      loginUseCase.execute('unknown@example.com', 'password123'),
    ).rejects.toThrow('Invalid credentials');

    expect(PasswordHasher.verify).not.toHaveBeenCalled();
    expect(TokenIssuer.issueAccessToken).not.toHaveBeenCalled();



});

it('should reject login when password is incorrect', async() => {

const userRepository: UserRepositoryPort = {
    findByEmail: jest.fn().mockResolvedValue({
        id: 'user-1',
        email: 'sara@example.com',
        passwordHash : 'stored-hash',
        role: 'editor',
        isActive: true,
    }),
};

const passwordHasher: PasswordHasherPort = {
    hash: jest.fn(),
    verify: jest.fn().mockResolvedValue(false),
};

const tokenIssuer: TokenIssuerPort = {
    issueAccessToken: jest.fn(),
};

const loginUseCase= new LoginUseCase (
    userRepository,
    passwordHasher,
    tokenIssuer,
);

await expect(
    loginUseCase.execute('sara@example.com', 'wrongPassword'),).rejects.toThrow('Invalid credentials');


expect(passwordHasher.verify).toHaveBeenCalledWith(
    'stored-hash',
    'wrongPassword',
);

expect(tokenIssuer.issueAccessToken).not.toHaveBeenCalled();
});



it('should reject login when user inactive', async() =>{

 const userRepository: UserRepositoryPort = {
    findByEmail: jest.fn().mockResolvedValue({
      id: 'user-1',
      email: 'sara@example.com',
      passwordHash: 'stored-hash',
      role: 'editor',
      isActive: false,
    }),
  };


  const passwordHasher: PasswordHasherPort={
    hash: jest.fn(),
    verify: jest.fn().mockResolvedValue(true),

  };

  const tokenIssuer: TokenIssuerPort={
    issueAccessToken: jest.fn(),
  };

  const loginUseCase = new LoginUseCase(
    userRepository,
    passwordHasher,
    tokenIssuer,
  );

await expect(
    loginUseCase.execute('sara@example.com', 'password123'),
).rejects.toThrow('Invalid credentials');

expect(passwordHasher.verify).not.toHaveBeenCalled();

expect(tokenIssuer.issueAccessToken).not.toHaveBeenCalled();

});

it( 'should return access token when login is successful', async() => {

    const userRepository: UserRepositoryPort = {
    findByEmail: jest.fn().mockResolvedValue({
      id: 'user-1',
      email: 'sara@example.com',
      passwordHash: 'stored-hash',
      role: 'editor',
      isActive: true,
    }),
  };


  const passwordHasher: PasswordHasherPort={
    hash: jest.fn(),
    verify: jest.fn().mockResolvedValue(true),

  };

  const tokenIssuer: TokenIssuerPort={
    issueAccessToken: jest.fn().mockResolvedValue('mock-access-token'),
  };

  const loginUseCase = new LoginUseCase(
    userRepository,
    passwordHasher,
    tokenIssuer,
  );

  const result = await loginUseCase.execute(
  'sara@example.com',
  'correctPassword',
);

  expect(result).toBe('mock-access-token');

  expect(passwordHasher.verify).toHaveBeenCalledWith(
  'stored-hash',
  'correctPassword',
);

  expect(tokenIssuer.issueAccessToken).toHaveBeenCalledWith(
     'user-1',
    'editor',
  );

});



});
