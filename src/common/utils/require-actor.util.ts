import { UnauthorizedException } from '@nestjs/common';
import type { CurrentUserPayload } from '../decorators/current-user.decorator';

export function requireActor(
  actor?: CurrentUserPayload,
): CurrentUserPayload {
  if (!actor?.sub) {
    throw new UnauthorizedException('Authenticated user is required');
  }

  return actor;
}
