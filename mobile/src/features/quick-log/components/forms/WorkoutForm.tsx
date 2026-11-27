import { ChipSelector, NumberField, TextField } from '@/components/ui';
import { strings } from '@/i18n/es';

import { WORKOUT_TYPES } from '../../domain/quickLogEntry';
import type { WorkoutFormInput } from '../../domain/quickLogEntry';
import { validateWorkout } from '../../domain/validators/workoutValidator';
import { QuickLogFormLayout } from '../QuickLogFormLayout';
import { useQuickLogForm } from '../useQuickLogForm';

const INITIAL_INPUT: WorkoutFormInput = { workoutType: null, durationMinutes: '', notes: '' };
const WORKOUT_TYPE_OPTIONS = WORKOUT_TYPES.map((value) => ({ value, label: strings.forms.workout.workoutTypes[value] }));

export function WorkoutForm(): React.JSX.Element {
  const labels = strings.forms.workout;
  const form = useQuickLogForm({
    kind: 'workout',
    initialInput: INITIAL_INPUT,
    validate: validateWorkout,
    fieldOrder: ['workoutType', 'durationMinutes', 'notes'],
  });
  return (
    <QuickLogFormLayout title={labels.title} isSubmitting={form.isSubmitting} onSave={form.submit} onCancel={form.cancel}>
      <ChipSelector
        label={labels.workoutType}
        options={WORKOUT_TYPE_OPTIONS}
        selectedValue={form.input.workoutType}
        onSelect={(value) => form.setField('workoutType', value)}
        errorMessage={form.errors.workoutType}
        containerRef={form.fieldRef('workoutType')}
      />
      <NumberField
        label={labels.durationMinutes}
        unit={strings.units.minutes}
        value={form.input.durationMinutes}
        onChangeText={(text) => form.setField('durationMinutes', text)}
        errorMessage={form.errors.durationMinutes}
        inputRef={form.fieldRef('durationMinutes')}
      />
      <TextField
        label={labels.notes}
        value={form.input.notes}
        onChangeText={(text) => form.setField('notes', text)}
        errorMessage={form.errors.notes}
        multiline
        maxLength={240}
        inputRef={form.fieldRef('notes')}
      />
    </QuickLogFormLayout>
  );
}
