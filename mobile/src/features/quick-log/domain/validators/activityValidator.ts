import { strings } from '@/i18n/es';

import { DURATION_RULE, collectErrors, optionalNumber, requiredChoice, requiredNumber, withoutUndefined } from '../fieldRules';
import type { ActivityFormInput, ActivityValues, ValidationResult } from '../quickLogEntry';

export function validateActivity(input: ActivityFormInput): ValidationResult<ActivityFormInput, ActivityValues> {
  const results = {
    activityType: requiredChoice(input.activityType, strings.validation.chooseActivityType),
    durationMinutes: requiredNumber(input.durationMinutes, DURATION_RULE, strings.validation.enterDuration),
    steps: optionalNumber(input.steps, {
      min: 0,
      max: 100000,
      maxDecimals: 0,
      rangeMessage: strings.validation.stepsRange,
    }),
  };
  if (results.activityType.ok && results.durationMinutes.ok && results.steps.ok) {
    return {
      ok: true,
      values: withoutUndefined({
        activityType: results.activityType.value,
        durationMinutes: results.durationMinutes.value,
        steps: results.steps.value,
      }),
    };
  }
  return { ok: false, errors: collectErrors(results) };
}
