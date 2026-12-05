import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';

import { LoginUseCase } from './application/login.use-case';
import type { LoginResult } from './application/login.use-case';

import { RefreshUseCase } from './application/refresh.use-case';
import type { RefreshResult } from './application/refresh.use-case';

import { RefreshTokenService } from './application/refresh-token.service';

import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthResponseDto } from './dto/auth-response.dto';

import { Throttle, minutes } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('api/v1/auth')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshUseCase: RefreshUseCase,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  // ================= LOGIN =================

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: minutes(1) } })
  @ApiOperation({
    summary: 'User login',
    description:
      'Authenticates a user using email and password. Limited to 5 requests per minute.',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login successful.',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data.',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid email or password.',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many login attempts.',
  })
  async login(
    @Body() dto: LoginDto,
  ): Promise<LoginResult> {
    try {
      return await this.loginUseCase.execute(
        dto.email,
        dto.password,
      );
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'Invalid credentials'
      ) {
        throw new UnauthorizedException(
          'Invalid email or password',
        );
      }

      throw error;
    }
  }

  // ================= REFRESH =================

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refresh authentication tokens',
    description:
      'Issues new authentication tokens using a valid refresh token and applies refresh token rotation.',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 200,
    description: 'Tokens refreshed successfully.',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data.',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid, expired or revoked refresh token.',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests.',
  })
  async refresh(
    @Body() dto: RefreshTokenDto,
  ): Promise<RefreshResult> {
    return this.refreshUseCase.execute(
      dto.refreshToken,
    );
  }

  // ================= LOGOUT =================

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'User logout',
    description:
      'Revokes the provided refresh token to prevent further token renewal.',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 204,
    description: 'Logout successful. No response body.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data.',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests.',
  })
  async logout(
    @Body() dto: RefreshTokenDto,
  ): Promise<void> {
    await this.refreshTokenService.revoke(
      dto.refreshToken,
    );
  }
}