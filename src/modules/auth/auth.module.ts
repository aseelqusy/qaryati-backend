
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { UserEntity } from '../users/entities/user.entity';

import { Argon2PasswordHasher } from './infrastructure/argon2-password-hasher';
import { JwtTokenIssuer } from './infrastructure/jwt-token-issuer';
import { TypeOrmUserRepository } from './infrastructure/typeorm-user.repository';

import { LoginUseCase } from './application/login.use-case';

import {
  USER_REPOSITORY,
  PASSWORD_HASHER,
  TOKEN_ISSUER,
} from './auth.tokens';

import type { UserRepositoryPort } from './domain/ports/user-repository.port';
import type { PasswordHasherPort } from './domain/ports/password-hasher.port';
import type { TokenIssuerPort } from './domain/ports/token-issuer.port';

@Module({

  controllers: [AuthController],


  imports: [
    ConfigModule,
    JwtModule.register({}),
    TypeOrmModule.forFeature([UserEntity]),
  ],

  providers: [
    {
      provide: USER_REPOSITORY,
      useClass: TypeOrmUserRepository,
    },
    {
      provide: PASSWORD_HASHER,
      useClass: Argon2PasswordHasher,
    },
    {
      provide: TOKEN_ISSUER,
      useClass: JwtTokenIssuer,
    },
    {
      provide: LoginUseCase,
      useFactory: (
        userRepository: UserRepositoryPort,
        passwordHasher: PasswordHasherPort,
        tokenIssuer: TokenIssuerPort,
      ) =>
        new LoginUseCase(
          userRepository,
          passwordHasher,
          tokenIssuer,
        ),
      inject: [
        USER_REPOSITORY,
        PASSWORD_HASHER,
        TOKEN_ISSUER,
      ],
    },
  ],

  exports: [LoginUseCase],
})
export class AuthModule {}
