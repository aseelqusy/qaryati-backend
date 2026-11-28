
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';
import type { Request } from 'express';

import { UsersService } from './users.service';
import {
  UsersAuditService,
  type AuditContext,
} from './users-audit.service';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';

import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@Controller('users')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly usersAuditService: UsersAuditService,
  ) {}

  private getAuditContext(request: Request): AuditContext {
    const user = request.user as
      | { id?: string }
      | undefined;

    if (!user?.id) {
      throw new UnauthorizedException(
        'Authenticated user not found',
      );
    }

    const header = request.headers['x-request-id'];

    const requestId =
      typeof header === 'string' &&
      header.trim().length > 0 &&
      header.length <= 255
        ? header
        : randomUUID();

    return {
      actorId: user.id,
      requestId,
    };
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.CREATED)
  async createUser(
    @Body() dto: CreateUserDto,
    @Req() request: Request,
  ) {
    return this.usersAuditService.createUser(
      {
        email: dto.email,
        password: dto.password,
        role: dto.role,
      },
      this.getAuditContext(request),
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.usersService.findById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async updateEmail(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
    @Req() request: Request,
  ) {
    return this.usersAuditService.updateEmail(
      id,
      dto.email,
      this.getAuditContext(request),
    );
  }

  @Patch(':id/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async updateRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserRoleDto,
    @Req() request: Request,
  ) {
    return this.usersAuditService.updateRole(
      id,
      dto.role,
      this.getAuditContext(request),
    );
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @Req() request: Request,
  ) {
    return this.usersAuditService.setActiveStatus(
      id,
      dto.isActive,
      this.getAuditContext(request),
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: Request,
  ): Promise<void> {
    await this.usersAuditService.softDelete(
      id,
      this.getAuditContext(request),
    );
  }
}
