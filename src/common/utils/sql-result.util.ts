/**
 * TypeORM returns a plain row array for `INSERT ... RETURNING` but a
 * `[rows, affectedCount]` tuple for `UPDATE ... RETURNING`.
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
