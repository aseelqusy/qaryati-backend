export const POPULATION_GROWTH = Symbol(
  'POPULATION_GROWTH',
);

export interface PopulationGrowthRow {
  referenceYear: number;
  population: number;
  previousYear: number | null;
  previousPopulation: number | null;
  populationChange: number | null;
  growthPercentage: number | null;
}

export interface PopulationGrowthPort {
  getGrowthReport(
    villageId: string,
  ): Promise<PopulationGrowthRow[]>;
}