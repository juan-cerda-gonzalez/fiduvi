import { strings } from '@/i18n/es';

import { collectErrors, requiredNumber } from '../fieldRules';
import type { ValidationResult, WeightFormInput, WeightValues } from '../quickLogEntry';

export function validateWeight(input: WeightFormInput): ValidationResult<WeightFormInput, WeightValues> {
  const results = {
    weightKilograms: requiredNumber(
      input.weightKilograms,
      { min: 20, max: 400, maxDecimals: 1, rangeMessage: strings.validation.weightRange },
      strings.validation.enterWeight,
    ),
  };
  if (results.weightKilograms.ok) {
    return { ok: true, values: { weightKilograms: results.weightKilograms.value } };
  }
  return { ok: false, errors: collectErrors(results) };
}
