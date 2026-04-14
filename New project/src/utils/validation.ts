import { HeroSmsValidationError } from '../integrations/herosms/herosms.errors';

export function ensureNonEmptyString(name: string, value: string | undefined | null): string {
  const normalizedValue = value?.trim();

  if (!normalizedValue) {
    throw new HeroSmsValidationError(`${name} is required`, { field: name });
  }

  return normalizedValue;
}

export function ensurePositiveInteger(name: string, value: number | undefined | null): number {
  if (value === undefined || value === null || !Number.isInteger(value) || value <= 0) {
    throw new HeroSmsValidationError(`${name} must be a positive integer`, { field: name });
  }

  return value;
}

export function ensureOptionalPositiveInteger(name: string, value: number | undefined | null): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return ensurePositiveInteger(name, value);
}
