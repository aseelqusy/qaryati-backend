import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { PopulationWriteTransactionService } from '../../infrastructure/population-write-transaction.service';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../../../common/decorators/current-user.decorator';
import { Roles } from '../../../../common/decorators/roles.decorator';
import { requireActor } from '../../../../common/utils/require-actor.util';
import { ExpectedVersionDto } from '../../../../common/dto/expected-version.dto';

import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';

import { CreatePopulationUseCase } from '../../application/use-cases/create-population.use-case';
import { UpdatePopulationUseCase } from '../../application/use-cases/update-population.use-case';
import { VerifyPopulationUseCase } from '../../application/use-cases/verify-population.use-case';
import { RejectPopulationUseCase } from '../../application/use-cases/reject-population.use-case';
import { DeletePopulationUseCase } from '../../application/use-cases/delete-population.use-case';

import { CreatePopulationDto } from '../dto/create-population.dto';
import { UpdatePopulationDto } from '../dto/update-population.dto';
import { RejectPopulationDto } from '../dto/reject-population.dto';
import { PopulationResponseDto } from '../dto/population-response.dto';

@ApiTags('population-records')
@ApiBearerAuth()
@Controller('api/v1')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PopulationWriteController {
 constructor(
  private readonly writes: PopulationWriteTransactionService,
) {}
  @Post('villages/:villageId/population-records')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({ summary: 'Create a population record' })
  async create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreatePopulationDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const result = await this.writes.create({
      villageId,
      value: dto.value,
      referenceYear: dto.referenceYear,
      sourceId: dto.sourceId,
      createdBy: user.sub,
    });

    return {
      record: PopulationResponseDto.fromProps(
        result.record.toPrimitives(),
      ),
      warnings: result.warnings,
    };
  }

  @Patch('population-records/:id')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({ summary: 'Update a population record' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePopulationDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const result = await this.writes.update({
      id,
      value: dto.value,
      referenceYear: dto.referenceYear,
      sourceId: dto.sourceId,
      expectedVersion: dto.expectedVersion,
      userId: user.sub,
      role: user.role,
    });

    return {
      record: PopulationResponseDto.fromProps(
        result.record.toPrimitives(),
      ),
      warnings: result.warnings,
    };
  }

  @Post('population-records/:id/verify')
  @Roles('verifier', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify a population record' })
  async verify(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ExpectedVersionDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const record = await this.writes.verify({
      id,
      expectedVersion: dto.expectedVersion,
      userId: user.sub,
      role: user.role,
    });

    return PopulationResponseDto.fromProps(
      record.toPrimitives(),
    );
  }

  @Post('population-records/:id/reject')
  @Roles('verifier', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a population record' })
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectPopulationDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const record = await this.writes.reject({
      id,
      expectedVersion: dto.expectedVersion,
      reason: dto.reason,
      userId: user.sub,
      role: user.role,
    });

    return PopulationResponseDto.fromProps(
      record.toPrimitives(),
    );
  }

  @Delete('population-records/:id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a population record' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExpectedVersionDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    await this.writes.remove({
      id,
      expectedVersion: query.expectedVersion,
      userId: user.sub,
      role: user.role,
    });
  }
}