import { strings } from '@/i18n/es';
import { countDecimals, parseDecimal, parseGroupedInteger } from '@/utils/parseDecimal';

export type FieldResult<Value> = { readonly ok: true; readonly value: Value } | { readonly ok: false; readonly error: string };

type NumberRule = {
  readonly min: number;
  readonly max: number;
  /** 0 for integers. */
  readonly maxDecimals: number;
  readonly rangeMessage: string;
};

function checkNumber(text: string, rule: NumberRule): FieldResult<number> {
  // Integer fields also accept Spanish thousands separators: "1.500" is 1500, not 1.5.
  const groupedInteger = rule.maxDecimals === 0 ? parseGroupedInteger(text) : null;
  if (groupedInteger !== null) {
    return groupedInteger < rule.min || groupedInteger > rule.max
      ? { ok: false, error: rule.rangeMessage }
      : { ok: true, value: groupedInteger };
  }
  const value = parseDecimal(text);
  if (value === null) {
    return { ok: false, error: strings.validation.notANumber };
  }
  const decimals = countDecimals(text);
  if (rule.maxDecimals === 0 && decimals > 0) {
    return { ok: false, error: strings.validation.notAnInteger };
  }
  if (decimals > rule.maxDecimals) {
    return { ok: false, error: strings.validation.oneDecimalMax };
  }
  if (value < rule.min || value > rule.max) {
    return { ok: false, error: rule.rangeMessage };
  }
  return { ok: true, value };
}

export function requiredNumber(text: string, rule: NumberRule, missingMessage: string): FieldResult<number> {
  return text.trim() === '' ? { ok: false, error: missingMessage } : checkNumber(text, rule);
}

/** Empty text is valid and yields `undefined` (the value is stored as absent). */
export function optionalNumber(text: string, rule: NumberRule): FieldResult<number | undefined> {
  return text.trim() === '' ? { ok: true, value: undefined } : checkNumber(text, rule);
}

export function requiredText(text: string, maxLength: number, missingMessage: string, tooLongMessage: string): FieldResult<string> {
  const trimmed = text.trim();
  if (trimmed === '') {
    return { ok: false, error: missingMessage };
  }
  return trimmed.length > maxLength ? { ok: false, error: tooLongMessage } : { ok: true, value: trimmed };
}

export function optionalText(text: string, maxLength: number, tooLongMessage: string): FieldResult<string | undefined> {
  const trimmed = text.trim();
  if (trimmed === '') {
    return { ok: true, value: undefined };
  }
  return trimmed.length > maxLength ? { ok: false, error: tooLongMessage } : { ok: true, value: trimmed };
}

export function requiredChoice<Choice extends string>(choice: Choice | null, missingMessage: string): FieldResult<Choice> {
  return choice === null ? { ok: false, error: missingMessage } : { ok: true, value: choice };
}

/** Collects the error of every failed field result, keyed by field name. */
export function collectErrors<Field extends string>(
  results: Readonly<Record<Field, FieldResult<unknown>>>,
): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  (Object.keys(results) as Field[]).forEach((field) => {
    const result = results[field];
    if (!result.ok) {
      errors[field] = result.error;
    }
  });
  return errors;
}

/** Drops keys whose value is `undefined`, so absent optional values are not stored. */
export function withoutUndefined<Values extends object>(values: Values): Values {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as Values;
}

export const DURATION_RULE: NumberRule = {
  min: 1,
  max: 600,
  maxDecimals: 0,
  rangeMessage: strings.validation.durationRange,
};
