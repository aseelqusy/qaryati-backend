import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Authenticates the request when a bearer token is present but keeps the route
 * public. Invalid credentials are treated as anonymous; unexpected failures
 * (for example the user lookup hitting the database) still surface.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = unknown>(err: unknown, user: TUser | false): TUser {
    if (err && !(err instanceof UnauthorizedException)) {
      throw err;
    }

    return (user || undefined) as TUser;
  }
}
