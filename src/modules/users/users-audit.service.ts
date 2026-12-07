import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import { PASSWORD_HASHER } from '../auth/auth.tokens';
import type { PasswordHasherPort } from '../auth/domain/ports/password-hasher.port';

import { DatabaseAuditService } from '../audit/services/database-audit.service';
import { UserEntity } from './entities/user.entity';
import { validatePassword } from '../security/password-policy';

export interface AuditContext {
  actorId: string;
  requestId: string;
}

export interface AuditedUserResponse {
  id: string;
  email: string;
  role: UserEntity['role'];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserInput {
  email: string;
  password: string;
  role: UserEntity['role'];
}

@Injectable()
export class UsersAuditService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly auditService: DatabaseAuditService,

    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
  ) {}

  private toResponse(user: UserEntity): AuditedUserResponse {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async createUser(
    input: CreateUserInput,
    context: AuditContext,
  ): Promise<AuditedUserResponse> {

    // Validate password policy before hashing.
    validatePassword(input.password);

    const passwordHash = await this.passwordHasher.hash(
      input.password,
    );

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(UserEntity);

      const existingUser = await repository.findOne({
        where: { email: input.email },
      });

      if (existingUser) {
        throw new ConflictException('Email already in use');
      }

      const user = repository.create({
        email: input.email,
        passwordHash,
        role: input.role,
        isActive: true,
        createdBy: context.actorId,
      });

      let savedUser: UserEntity;

      try {
        savedUser = await repository.save(user);
      } catch (error: unknown) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === '23505'
        ) {
          throw new ConflictException('Email already in use');
        }

        throw error;
      }

      await this.auditService.recordInTransaction(
        {
          userId: context.actorId,
          action: 'CREATE_USER',
          entity: 'users',
          entityId: savedUser.id,
          before: null,
          after: {
            email: savedUser.email,
            role: savedUser.role,
            isActive: savedUser.isActive,
          },
          requestId: context.requestId,
        },
        manager,
      );

      return this.toResponse(savedUser);
    });
  }

  async updateEmail(
    id: string,
    email: string,
    context: AuditContext,
  ): Promise<AuditedUserResponse> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(UserEntity);

      const user = await repository.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const existing = await repository.findOne({
        where: { email },
      });

      if (existing && existing.id !== id) {
        throw new ConflictException('Email already in use');
      }

      const before = {
        email: user.email,
      };

      user.email = email;

      const updated = await repository.save(user);

      await this.auditService.recordInTransaction(
        {
          userId: context.actorId,
          action: 'UPDATE_EMAIL',
          entity: 'users',
          entityId: id,
          before,
          after: {
            email: updated.email,
          },
          requestId: context.requestId,
        },
        manager,
      );

      return this.toResponse(updated);
    });
  }

  async updateRole(
    id: string,
    role: UserEntity['role'],
    context: AuditContext,
  ): Promise<AuditedUserResponse> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(UserEntity);

      const user = await repository.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const before = {
        role: user.role,
      };

      user.role = role;

      const updated = await repository.save(user);

      await this.auditService.recordInTransaction(
        {
          userId: context.actorId,
          action: 'UPDATE_ROLE',
          entity: 'users',
          entityId: id,
          before,
          after: {
            role: updated.role,
          },
          requestId: context.requestId,
        },
        manager,
      );

      return this.toResponse(updated);
    });
  }

  async setActiveStatus(
    id: string,
    isActive: boolean,
    context: AuditContext,
  ): Promise<AuditedUserResponse> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(UserEntity);

      const user = await repository.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const before = {
        isActive: user.isActive,
      };

      user.isActive = isActive;

      const updated = await repository.save(user);

      await this.auditService.recordInTransaction(
        {
          userId: context.actorId,
          action: 'UPDATE_STATUS',
          entity: 'users',
          entityId: id,
          before,
          after: {
            isActive: updated.isActive,
          },
          requestId: context.requestId,
        },
        manager,
      );

      return this.toResponse(updated);
    });
  }

  async softDelete(
    id: string,
    context: AuditContext,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(UserEntity);

      const user = await repository.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const before = {
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      };

      await repository.softDelete(id);

      await this.auditService.recordInTransaction(
        {
          userId: context.actorId,
          action: 'SOFT_DELETE',
          entity: 'users',
          entityId: id,
          before,
          after: null,
          requestId: context.requestId,
        },
        manager,
      );
    });
  }
}