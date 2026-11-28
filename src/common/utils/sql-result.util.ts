/**
 * TypeORM returns a plain row array for `INSERT ... RETURNING` but a
 * `[rows, affectedCount]` tuple for `UPDATE`/`DELETE ... RETURNING`.
 * These helpers normalise both shapes.
 */
export function firstReturnedRow<T>(result: unknown): T | null {
  if (!Array.isArray(result)) {
    return null;
  }

  const [first] = result as unknown[];

  if (Array.isArray(first)) {
    return ((first as T[])[0] ?? null) as T | null;
  }

  return (first as T | undefined) ?? null;
}

export function affectedRowCount(result: unknown): number {
  if (!Array.isArray(result)) {
    return 0;
  }

  const [, affected] = result as unknown[];

  if (Array.isArray(result[0]) && typeof affected === 'number') {
    return affected;
  }

  return result.length;
}
