import {
  IsString,
  Matches,
} from 'class-validator';

import { VerifyPopulationDto } from './verify-population.dto';

export class RejectPopulationDto
  extends VerifyPopulationDto
{
  @IsString()
  @Matches(/\S/, {
    message: 'Rejection reason is required',
  })
  reason!: string;
}