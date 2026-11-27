import { strings } from '@/i18n/es';

import { DURATION_RULE, collectErrors, optionalText, requiredChoice, requiredNumber, withoutUndefined } from '../fieldRules';
import type { ValidationResult, WorkoutFormInput, WorkoutValues } from '../quickLogEntry';

export function validateWorkout(input: WorkoutFormInput): ValidationResult<WorkoutFormInput, WorkoutValues> {
  const results = {
    workoutType: requiredChoice(input.workoutType, strings.validation.chooseWorkoutType),
    durationMinutes: requiredNumber(input.durationMinutes, DURATION_RULE, strings.validation.enterDuration),
    notes: optionalText(input.notes, 200, strings.validation.notesTooLong),
  };
  if (results.workoutType.ok && results.durationMinutes.ok && results.notes.ok) {
    return {
      ok: true,
      values: withoutUndefined({
        workoutType: results.workoutType.value,
        durationMinutes: results.durationMinutes.value,
        notes: results.notes.value,
      }),
    };
  }
  return { ok: false, errors: collectErrors(results) };
}
