import type {UserRepositoryPort} from '../domain/ports/user-repository.port';
import type { PasswordHasherPort } from '../domain/ports/password-hasher.port';
import type { TokenIssuerPort } from '../domain/ports/token-issuer.port';

export class LoginUseCase {
        constructor(
     private readonly userRepository: UserRepositoryPort,
     private readonly passwordHasher: PasswordHasherPort,
     private readonly tokenIssuer: TokenIssuerPort,


    ) {}

    async execute(email: string, password: string): Promise<string> {
        const user = await this.userRepository.findByEmail(email);
        if (user=== null){
            throw new Error('Invalid credentials');
        }
        if (!user.isActive){
            throw new Error('Invalid credentials');
        }

        const isPasswordValid = await this.passwordHasher.verify(
           user.passwordHash ,
           password,
        )
        if (!isPasswordValid){
            throw new Error("Invalid credentials");
        }
          return this.tokenIssuer.issueAccessToken(user.id, user.role);

    }


}
