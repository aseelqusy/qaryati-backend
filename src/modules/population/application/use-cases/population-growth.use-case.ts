import {
  Injectable,
  Inject,
  NotFoundException,
} from '@nestjs/common';

import {
  POPULATION_GROWTH,
  type PopulationGrowthPort,
  type PopulationGrowthRow,
} from '../../domain/ports/population-growth.port';

import {
  VILLAGE_LOOKUP,
  type VillageLookupPort,
} from '../../domain/ports/village-lookup.port';

@Injectable()
export class PopulationGrowthUseCase {
  constructor(
    @Inject(POPULATION_GROWTH)
    private readonly growth: PopulationGrowthPort,

    @Inject(VILLAGE_LOOKUP)
    private readonly villageLookup: VillageLookupPort,
  ) {}

  async execute(
    villageId: string,
  ): Promise<PopulationGrowthRow[]> {
    const exists =
      await this.villageLookup.exists(villageId);

    if (!exists) {
      throw new NotFoundException(
        'Village not found',
      );
    }

    return this.growth.getGrowthReport(villageId);
  }
}