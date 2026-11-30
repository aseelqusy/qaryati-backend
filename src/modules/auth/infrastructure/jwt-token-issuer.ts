import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Injectable } from '@nestjs/common';


import type { TokenIssuerPort } from '../domain/ports/token-issuer.port';

@Injectable()
export class JwtTokenIssuer implements TokenIssuerPort {
    constructor (
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,


    ) {}

   async issueAccessToken(
    userId: string,
    role: 'viewer' | 'editor' | 'verifier' | 'admin',
  ): Promise<string> {
    const secret = this.configService.getOrThrow<string>('JWT_SECRET');

    return this.jwtService.signAsync(
      {
        sub: userId,
        role: role,
      },
      {
        secret: secret,
        expiresIn: '15m',
        algorithm: 'HS256',
      },
    );
  }

}
