import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(Math.floor(Number.MAX_SAFE_INTEGER / 100))
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size = 20;

  get offset(): number {
    return (this.page - 1) * this.size;
  }
}