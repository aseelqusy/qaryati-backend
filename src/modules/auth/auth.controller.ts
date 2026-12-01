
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

import { LoginUseCase } from './application/login.use-case';
import type { LoginResult } from './application/login.use-case';

import { RefreshUseCase } from './application/refresh.use-case';
import type { RefreshResult } from './application/refresh.use-case';

import { RefreshTokenService } from './application/refresh-token.service';

import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { Throttle, minutes } from '@nestjs/throttler';


@Controller('auth')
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

  @Post('login')
@HttpCode(HttpStatus.OK)
@Throttle({ default: { limit: 5, ttl: minutes(1) } })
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

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body() dto: RefreshTokenDto,
  ): Promise<RefreshResult> {
    return this.refreshUseCase.execute(
      dto.refreshToken,
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Body() dto: RefreshTokenDto,
  ): Promise<void> {
    await this.refreshTokenService.revoke(
      dto.refreshToken,
    );
  }
}
