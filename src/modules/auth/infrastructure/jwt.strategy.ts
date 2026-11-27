
import {
  Injectable,
  Inject,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';

import {
  ExtractJwt,
  Strategy,
} from 'passport-jwt';

import { USER_REPOSITORY } from '../auth.tokens';

import type {
  UserRepositoryPort,
} from '../domain/ports/user-repository.port';

interface JwtPayload {
  sub: string;
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(
  Strategy,
  'jwt',
) {
  constructor(
    configService: ConfigService,

    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
  ) {
    super({
      jwtFromRequest:
        ExtractJwt.fromAuthHeaderAsBearerToken(),

      ignoreExpiration: false,

      secretOrKey:
        configService.getOrThrow<string>('JWT_SECRET'),

      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload) {
    if (
      !payload ||
      typeof payload.sub !== 'string'
    ) {
      throw new UnauthorizedException(
        'Invalid access token',
      );
    }

    const user = await this.userRepository.findById(
      payload.sub,
    );

    if (!user || !user.isActive) {
      throw new UnauthorizedException(
        'User not found or inactive',
      );
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
