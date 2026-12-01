import { EconomicActivityType } from '../entities/economic-activity.entity';
import { FacilityType } from '../entities/facility.entity';

export class EconomicActivityResponseDto {
  id!: string;
  villageId!: string;
  type!: EconomicActivityType;
  name!: string;
  description!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
}

export class FacilityResponseDto {
  id!: string;
  villageId!: string;
  type!: FacilityType;
  name!: string;
  createdAt!: Date;
  updatedAt!: Date;
}

export class PaginatedResponseDto<T> {
  items!: T[];
  total!: number;
  page!: number;
  size!: number;
}