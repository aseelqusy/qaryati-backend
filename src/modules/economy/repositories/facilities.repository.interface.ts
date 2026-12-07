import { FacilityEntity } from '../entities/facility.entity';
import { QueryFacilityDto } from '../dto/query-facility.dto';

export const FACILITIES_REPOSITORY = Symbol('FACILITIES_REPOSITORY');

export interface FacilitiesRepository {
  findByVillage(
    villageId: string,
    query: QueryFacilityDto,
  ): Promise<[FacilityEntity[], number]>;

  findById(id: string): Promise<FacilityEntity | null>;

  create(data: Partial<FacilityEntity>): Promise<FacilityEntity>;

  update(
    id: string,
    data: Partial<FacilityEntity>,
  ): Promise<FacilityEntity | null>;

  softDelete(id: string): Promise<boolean>;

  villageExists(villageId: string): Promise<boolean>;
}
