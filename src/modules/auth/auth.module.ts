
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthController } from './auth.controller';

import { UserEntity } from '../users/entities/user.entity';
import { RefreshTokenEntity } from './entities/refresh-token.entity';

import { Argon2PasswordHasher } from './infrastructure/argon2-password-hasher';
import { JwtTokenIssuer } from './infrastructure/jwt-token-issuer';
import { TypeOrmUserRepository } from './infrastructure/typeorm-user.repository';
import { RefreshTokenHasher } from './infrastructure/refresh-token-hasher';
import { TypeOrmRefreshTokenRepository } from './infrastructure/typeorm-refresh-token.repository';
import { JwtStrategy } from './infrastructure/jwt.strategy';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

import { LoginUseCase } from './application/login.use-case';
import { RefreshTokenService } from './application/refresh-token.service';
import { RefreshUseCase } from './application/refresh.use-case';

import {
  USER_REPOSITORY,
  PASSWORD_HASHER,
  TOKEN_ISSUER,
  REFRESH_TOKEN_REPOSITORY,
} from './auth.tokens';

import type { UserRepositoryPort } from './domain/ports/user-repository.port';
import type { PasswordHasherPort } from './domain/ports/password-hasher.port';
import type { TokenIssuerPort } from './domain/ports/token-issuer.port';
import type { RefreshTokenRepositoryPort } from './domain/ports/refresh-token-repository.port';

@Module({
  imports: [
    ConfigModule,
    JwtModule.register({}),
    TypeOrmModule.forFeature([
      UserEntity,
      RefreshTokenEntity,
    ]),
  ],

  controllers: [AuthController],

  providers: [
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,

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
      provide: REFRESH_TOKEN_REPOSITORY,
      useClass: TypeOrmRefreshTokenRepository,
    },

    RefreshTokenHasher,

    {
      provide: RefreshTokenService,
      useFactory: (
        repository: RefreshTokenRepositoryPort,
        hasher: RefreshTokenHasher,
      ) => new RefreshTokenService(repository, hasher),
      inject: [
        REFRESH_TOKEN_REPOSITORY,
        RefreshTokenHasher,
      ],
    },

    {
      provide: LoginUseCase,
      useFactory: (
        userRepository: UserRepositoryPort,
        passwordHasher: PasswordHasherPort,
        tokenIssuer: TokenIssuerPort,
        refreshTokenService: RefreshTokenService,
      ) =>
        new LoginUseCase(
          userRepository,
          passwordHasher,
          tokenIssuer,
          refreshTokenService,
        ),
      inject: [
        USER_REPOSITORY,
        PASSWORD_HASHER,
        TOKEN_ISSUER,
        RefreshTokenService,
      ],
    },

    {
      provide: RefreshUseCase,
      useFactory: (
        userRepository: UserRepositoryPort,
        tokenIssuer: TokenIssuerPort,
        refreshTokenRepository: RefreshTokenRepositoryPort,
        hasher: RefreshTokenHasher,
        refreshTokenService: RefreshTokenService,
      ) =>
        new RefreshUseCase(
          userRepository,
          tokenIssuer,
          refreshTokenRepository,
          hasher,
          refreshTokenService,
        ),
      inject: [
        USER_REPOSITORY,
        TOKEN_ISSUER,
        REFRESH_TOKEN_REPOSITORY,
        RefreshTokenHasher,
        RefreshTokenService,
      ],
    },
  ],

  exports: [
  LoginUseCase,
  RefreshTokenService,
  RefreshUseCase,
  JwtAuthGuard,
  RolesGuard,
  PASSWORD_HASHER,
],
})
export class AuthModule {}
