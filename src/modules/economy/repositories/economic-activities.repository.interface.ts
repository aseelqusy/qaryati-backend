import { EconomicActivityEntity } from '../entities/economic-activity.entity';
import { QueryEconomicActivityDto } from '../dto/query-economic-activity.dto';

export const ECONOMIC_ACTIVITIES_REPOSITORY = Symbol(
  'ECONOMIC_ACTIVITIES_REPOSITORY',
);

export interface EconomicActivitiesRepository {
  findByVillage(
    villageId: string,
    query: QueryEconomicActivityDto,
  ): Promise<[EconomicActivityEntity[], number]>;

  findById(id: string): Promise<EconomicActivityEntity | null>;

  create(
    data: Partial<EconomicActivityEntity>,
  ): Promise<EconomicActivityEntity>;

  update(
    id: string,
    data: Partial<EconomicActivityEntity>,
  ): Promise<EconomicActivityEntity | null>;

  softDelete(id: string): Promise<boolean>;

  villageExists(villageId: string): Promise<boolean>;
}
