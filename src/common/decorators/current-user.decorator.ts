
import {
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';

export interface CurrentUserPayload {
  sub: string;
  email: string;
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}

export const CurrentUser = createParamDecorator(
  (
    data: keyof CurrentUserPayload | undefined,
    ctx: ExecutionContext,
  ) => {
    const request = ctx.switchToHttp().getRequest<{
      user?: CurrentUserPayload;
    }>();

    const user = request.user;

    if (!user) {
      return undefined;
    }

    return data ? user[data] : user;
  },
);
