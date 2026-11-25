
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
import { LoginDto } from './dto/login.dto';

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
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
  ): Promise<{ accessToken: string }> {
    try {
      const accessToken = await this.loginUseCase.execute(
        dto.email,
        dto.password,
      );

      return { accessToken };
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
}
