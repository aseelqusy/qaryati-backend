
import {
  Controller,
  Get,
  ParseUUIDPipe,
  Param,
  UseGuards,
} from '@nestjs/common';

import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Endpoints will be activated after JWT and RBAC guards
  // are implemented in T4.
}
