import { strings } from '@/i18n/es';

import { collectErrors, optionalNumber, requiredChoice, requiredText, withoutUndefined } from '../fieldRules';
import type { MealFormInput, MealValues, ValidationResult } from '../quickLogEntry';

export function validateMeal(input: MealFormInput): ValidationResult<MealFormInput, MealValues> {
  const results = {
    mealType: requiredChoice(input.mealType, strings.validation.chooseMealType),
    description: requiredText(input.description, 80, strings.validation.enterDescription, strings.validation.descriptionTooLong),
    calories: optionalNumber(input.calories, {
      min: 0,
      max: 5000,
      maxDecimals: 0,
      rangeMessage: strings.validation.caloriesRange,
    }),
    proteinGrams: optionalNumber(input.proteinGrams, {
      min: 0,
      max: 300,
      maxDecimals: 1,
      rangeMessage: strings.validation.proteinRange,
    }),
  };
  if (results.mealType.ok && results.description.ok && results.calories.ok && results.proteinGrams.ok) {
    return {
      ok: true,
      values: withoutUndefined({
        mealType: results.mealType.value,
        description: results.description.value,
        calories: results.calories.value,
        proteinGrams: results.proteinGrams.value,
      }),
    };
  }
  return { ok: false, errors: collectErrors(results) };
}
