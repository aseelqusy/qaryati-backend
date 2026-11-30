import { ApiParam, ApiQuery } from '@nestjs/swagger';
import { ApiResponse } from '@nestjs/swagger';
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
  @ApiResponse({"status":201,"description":"Resource created successfully","schema":{"type":"object","properties":{"record":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"villageId":{"type":"string","format":"uuid"},"value":{"type":"integer","minimum":1,"maximum":2147483647},"referenceYear":{"type":"integer","minimum":1800,"maximum":2026},"sourceId":{"type":"string","format":"uuid"},"status":{"type":"string","enum":["pending","verified","rejected"]},"rejectionReason":{"type":"string","nullable":true},"version":{"type":"integer","minimum":1},"updatedAt":{"type":"string","format":"date-time","nullable":true},"reliability":{"type":"integer","nullable":true}},"required":["id","villageId","value","referenceYear","sourceId","status","rejectionReason","version","updatedAt","reliability"]},"warnings":{"type":"array","items":{"type":"object","properties":{"code":{"type":"string"},"fromYear":{"type":"integer"},"toYear":{"type":"integer"},"growthPercentage":{"type":"number"},"message":{"type":"string"}},"required":["code","fromYear","toYear","growthPercentage","message"]}}},"required":["record","warnings"]}})
  @ApiParam({"name":"villageId","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
  @ApiResponse({ status: 409, description: 'Duplicate record, invalid state or version conflict' })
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
  @ApiResponse({"status":200,"description":"Successful operation","schema":{"type":"object","properties":{"record":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"villageId":{"type":"string","format":"uuid"},"value":{"type":"integer","minimum":1,"maximum":2147483647},"referenceYear":{"type":"integer","minimum":1800,"maximum":2026},"sourceId":{"type":"string","format":"uuid"},"status":{"type":"string","enum":["pending","verified","rejected"]},"rejectionReason":{"type":"string","nullable":true},"version":{"type":"integer","minimum":1},"updatedAt":{"type":"string","format":"date-time","nullable":true},"reliability":{"type":"integer","nullable":true}},"required":["id","villageId","value","referenceYear","sourceId","status","rejectionReason","version","updatedAt","reliability"]},"warnings":{"type":"array","items":{"type":"object","properties":{"code":{"type":"string"},"fromYear":{"type":"integer"},"toYear":{"type":"integer"},"growthPercentage":{"type":"number"},"message":{"type":"string"}},"required":["code","fromYear","toYear","growthPercentage","message"]}}},"required":["record","warnings"]}})
  @ApiParam({"name":"id","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
  @ApiResponse({ status: 409, description: 'Duplicate record, invalid state or version conflict' })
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
  @ApiResponse({"status":200,"description":"Successful operation","schema":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"villageId":{"type":"string","format":"uuid"},"value":{"type":"integer","minimum":1,"maximum":2147483647},"referenceYear":{"type":"integer","minimum":1800,"maximum":2026},"sourceId":{"type":"string","format":"uuid"},"status":{"type":"string","enum":["pending","verified","rejected"]},"rejectionReason":{"type":"string","nullable":true},"version":{"type":"integer","minimum":1},"updatedAt":{"type":"string","format":"date-time","nullable":true},"reliability":{"type":"integer","nullable":true}},"required":["id","villageId","value","referenceYear","sourceId","status","rejectionReason","version","updatedAt","reliability"]}})
  @ApiParam({"name":"id","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
  @ApiResponse({ status: 409, description: 'Duplicate record, invalid state or version conflict' })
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
  @ApiResponse({"status":200,"description":"Successful operation","schema":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"villageId":{"type":"string","format":"uuid"},"value":{"type":"integer","minimum":1,"maximum":2147483647},"referenceYear":{"type":"integer","minimum":1800,"maximum":2026},"sourceId":{"type":"string","format":"uuid"},"status":{"type":"string","enum":["pending","verified","rejected"]},"rejectionReason":{"type":"string","nullable":true},"version":{"type":"integer","minimum":1},"updatedAt":{"type":"string","format":"date-time","nullable":true},"reliability":{"type":"integer","nullable":true}},"required":["id","villageId","value","referenceYear","sourceId","status","rejectionReason","version","updatedAt","reliability"]}})
  @ApiParam({"name":"id","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
  @ApiResponse({ status: 409, description: 'Duplicate record, invalid state or version conflict' })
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
  @ApiResponse({"status":204,"description":"Resource deleted successfully"})
  @ApiParam({"name":"id","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiQuery({"name":"expectedVersion","required":true,"schema":{"type":"integer","minimum":1}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
  @ApiResponse({ status: 409, description: 'Duplicate record, invalid state or version conflict' })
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