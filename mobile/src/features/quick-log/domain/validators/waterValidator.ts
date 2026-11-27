import { strings } from '@/i18n/es';

import { collectErrors, requiredNumber } from '../fieldRules';
import type { ValidationResult, WaterFormInput, WaterValues } from '../quickLogEntry';

export function validateWater(input: WaterFormInput): ValidationResult<WaterFormInput, WaterValues> {
  const results = {
    amountMilliliters: requiredNumber(
      input.amountMilliliters,
      { min: 50, max: 5000, maxDecimals: 0, rangeMessage: strings.validation.waterRange },
      strings.validation.enterWater,
    ),
  };
  if (results.amountMilliliters.ok) {
    return { ok: true, values: { amountMilliliters: results.amountMilliliters.value } };
  }
  return { ok: false, errors: collectErrors(results) };
}
