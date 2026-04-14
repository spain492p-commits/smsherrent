export type QueryValue = string | number | boolean | null | undefined;

/**
 * Removes empty query params and normalizes scalar values to strings.
 */
export function normalizeQueryParams(params: Record<string, QueryValue>): Record<string, string> {
  return Object.entries(params).reduce<Record<string, string>>((acc, [key, value]) => {
    if (value === undefined || value === null) {
      return acc;
    }

    if (typeof value === 'string') {
      const trimmedValue = value.trim();

      if (!trimmedValue) {
        return acc;
      }

      acc[key] = trimmedValue;
      return acc;
    }

    acc[key] = String(value);
    return acc;
  }, {});
}
