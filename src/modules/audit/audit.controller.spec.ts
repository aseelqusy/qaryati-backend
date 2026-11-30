
import {
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';

import { AuditController } from './audit.controller';
import { RolesGuard } from '../auth/guards/roles.guard';

describe('AuditController permissions', () => {
  const reflector = new Reflector();
  const rolesGuard = new RolesGuard(reflector);

  const controller = new AuditController(
    {} as DataSource,
  );

  function canAccess(role: string): boolean {
    const context = {
      getHandler: () => controller.findAll,
      getClass: () => AuditController,
      switchToHttp: () => ({
        getRequest: () => ({
          user: { role },
        }),
      }),
    } as unknown as ExecutionContext;

    return rolesGuard.canActivate(context);
  }

  it('allows admin', () => {
    expect(canAccess('admin')).toBe(true);
  });

  it('allows verifier', () => {
    expect(canAccess('verifier')).toBe(true);
  });

  it('blocks editor', () => {
    expect(() => canAccess('editor')).toThrow(
      ForbiddenException,
    );
  });

  it('blocks viewer', () => {
    expect(() => canAccess('viewer')).toThrow(
      ForbiddenException,
    );
  });
});
