
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { AuditModule } from '../audit/audit.module';

import { UserEntity } from './entities/user.entity';
import { UsersService } from './users.service';
import { UsersAuditService } from './users-audit.service';

import { UsersRepository } from './repositories/users.repository';
import { TypeOrmUsersRepository } from './repositories/typeorm-users.repository';

import { UsersController } from './users.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity]),
    AuthModule,
    AuditModule,
  ],

  controllers: [UsersController],

  providers: [
    UsersService,
    UsersAuditService,
    {
      provide: UsersRepository,
      useClass: TypeOrmUsersRepository,
    },
  ],

  exports: [UsersService],
})
export class UsersModule {}
