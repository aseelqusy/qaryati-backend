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

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';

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
import { UserResponseDto } from './dto/user-response.dto';

@ApiTags('Users')
@ApiBearerAuth()
@ApiResponse({
  status: 401,
  description: 'Missing or invalid access token.',
})
@ApiResponse({
  status: 403,
  description: 'Access denied. Admin role required.',
})
@ApiResponse({
  status: 429,
  description: 'Too many requests.',
})
@Controller('api/v1/users')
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

    const requestId = request.id;

    if (typeof requestId !== 'string') {
      throw new Error('Request ID is missing');
    }

    return {
      actorId: user.id,
      requestId,
    };
  }

  // ================= CREATE USER =================

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new user',
    description:
      'Creates a new user with the specified role and records an audit log. Admin only.',
  })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({
    status: 201,
    description: 'User created successfully.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid user data.',
  })
  @ApiResponse({
    status: 409,
    description: 'Email already exists.',
  })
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

  // ================= GET ALL USERS =================

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({
    summary: 'Get all users',
    description:
      'Returns the list of users without password hashes. Admin only.',
  })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully.',
    type: UserResponseDto,
    isArray: true,
  })
  async findAll() {
    return this.usersService.findAll();
  }

  // ================= GET USER BY ID =================

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({
    summary: 'Get user by ID',
    description:
      'Returns a user by their unique UUID. Admin only.',
  })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    type: String,
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'User retrieved successfully.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid user UUID.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.usersService.findById(id);
  }

  // ================= UPDATE EMAIL =================

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({
    summary: 'Update user email',
    description:
      'Updates the user email address and records an audit log. Admin only.',
  })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    type: String,
    format: 'uuid',
  })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({
    status: 200,
    description: 'User email updated successfully.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID or email address.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  @ApiResponse({
    status: 409,
    description: 'Email already exists.',
  })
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

  // ================= UPDATE ROLE =================

  @Patch(':id/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({
    summary: 'Update user role',
    description:
      'Changes the user role and records an audit log. Admin only.',
  })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    type: String,
    format: 'uuid',
  })
  @ApiBody({ type: UpdateUserRoleDto })
  @ApiResponse({
    status: 200,
    description: 'User role updated successfully.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID or user role.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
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

  // ================= UPDATE STATUS =================

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({
    summary: 'Activate or deactivate a user',
    description:
      'Updates the active status of a user and records an audit log. Admin only.',
  })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    type: String,
    format: 'uuid',
  })
  @ApiBody({ type: UpdateUserStatusDto })
  @ApiResponse({
    status: 200,
    description: 'User status updated successfully.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID or status value.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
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

  // ================= DELETE USER =================

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Soft delete a user',
    description:
      'Soft deletes a user and records an audit log. Admin only.',
  })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    type: String,
    format: 'uuid',
  })
  @ApiResponse({
    status: 204,
    description: 'User deleted successfully. No response body.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid user UUID.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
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