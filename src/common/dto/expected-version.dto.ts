import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

/**
 * Concurrency token for updates and deletes of versioned records.
 * Used both as a request body field and, for DELETE requests, a query parameter.
 */
export class ExpectedVersionDto {
  @ApiProperty({
    type: Number,
    minimum: 1,
    description: 'Version the client read; a stale value returns 409',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  expectedVersion!: number;
}
