const DECIMAL_PATTERN = /^\d+([.,]\d+)?$/;

/**
 * Parses user-typed decimal text, accepting a comma or a dot as decimal separator.
 * Returns `null` for empty or non-numeric text. Leading and trailing spaces are ignored.
 */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (!DECIMAL_PATTERN.test(trimmed)) {
    return null;
  }
  return Number(trimmed.replace(',', '.'));
}

/** Number of digits after the decimal separator of user-typed text (0 when none). */
export function countDecimals(text: string): number {
  const [, fraction] = text.trim().split(/[.,]/);
  return fraction?.length ?? 0;
}

// The first group cannot be zero: "0.250" is a decimal, not 250.
const GROUPED_INTEGER_PATTERN = /^[1-9]\d{0,2}(\.\d{3})+$/;

/**
 * Parses an integer written with Spanish thousands separators ("1.500" → 1500, "10.000" → 10000).
 * Returns `null` unless every group after the first has exactly three digits, so "1.5" or "1,500"
 * are not read as integers. Only integer-only fields use it: in decimal fields a dot is decimal.
 */
export function parseGroupedInteger(text: string): number | null {
  const trimmed = text.trim();
  return GROUPED_INTEGER_PATTERN.test(trimmed) ? Number(trimmed.replace(/\./g, '')) : null;
}
