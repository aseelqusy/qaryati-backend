import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import type {
  PopulationGrowthPort,
  PopulationGrowthRow,
} from '../../domain/ports/population-growth.port';

@Injectable()
export class PopulationGrowthAdapter
  implements PopulationGrowthPort
{
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async getGrowthReport(
    villageId: string,
  ): Promise<PopulationGrowthRow[]> {
    const query = `
      WITH ranked_records AS (
        SELECT
          p.id,
          p.reference_year,
          p.value,

          ROW_NUMBER() OVER (
            PARTITION BY p.reference_year
            ORDER BY
              COALESCE(s.reliability, 0) DESC,
              p.updated_at DESC,
              p.id ASC
          ) AS rn

        FROM population_records p

        LEFT JOIN sources s
          ON p.source_id = s.id
          AND s.deleted_at IS NULL

        WHERE p.village_id = $1
          AND p.deleted_at IS NULL
          AND p.status = 'verified'
      ),

      primary_records AS (
        SELECT
          reference_year,
          value

        FROM ranked_records
        WHERE rn = 1
      ),

      growth_records AS (
        SELECT
          reference_year,
          value,

          LAG(reference_year) OVER (
            ORDER BY reference_year
          ) AS previous_year,

          LAG(value) OVER (
            ORDER BY reference_year
          ) AS previous_population

        FROM primary_records
      )

      SELECT
        reference_year AS "referenceYear",
        value AS "population",
        previous_year AS "previousYear",
        previous_population AS "previousPopulation",

        value - previous_population
          AS "populationChange",

        ROUND(
          (value::numeric - previous_population)
          * 100
          / NULLIF(previous_population, 0),
          2
        )::double precision
          AS "growthPercentage"

      FROM growth_records
      ORDER BY reference_year ASC
    `;

    return this.dataSource.query(query, [villageId]);
  }
}