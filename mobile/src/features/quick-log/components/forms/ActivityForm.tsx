import { ChipSelector, NumberField } from '@/components/ui';
import { strings } from '@/i18n/es';

import { ACTIVITY_TYPES } from '../../domain/quickLogEntry';
import type { ActivityFormInput } from '../../domain/quickLogEntry';
import { validateActivity } from '../../domain/validators/activityValidator';
import { QuickLogFormLayout } from '../QuickLogFormLayout';
import { useQuickLogForm } from '../useQuickLogForm';

const INITIAL_INPUT: ActivityFormInput = { activityType: null, durationMinutes: '', steps: '' };
const ACTIVITY_TYPE_OPTIONS = ACTIVITY_TYPES.map((value) => ({
  value,
  label: strings.forms.activity.activityTypes[value],
}));

export function ActivityForm(): React.JSX.Element {
  const labels = strings.forms.activity;
  const form = useQuickLogForm({
    kind: 'activity',
    initialInput: INITIAL_INPUT,
    validate: validateActivity,
    fieldOrder: ['activityType', 'durationMinutes', 'steps'],
  });
  return (
    <QuickLogFormLayout title={labels.title} isSubmitting={form.isSubmitting} onSave={form.submit} onCancel={form.cancel}>
      <ChipSelector
        label={labels.activityType}
        options={ACTIVITY_TYPE_OPTIONS}
        selectedValue={form.input.activityType}
        onSelect={(value) => form.setField('activityType', value)}
        errorMessage={form.errors.activityType}
        containerRef={form.fieldRef('activityType')}
      />
      <NumberField
        label={labels.durationMinutes}
        unit={strings.units.minutes}
        value={form.input.durationMinutes}
        onChangeText={(text) => form.setField('durationMinutes', text)}
        errorMessage={form.errors.durationMinutes}
        inputRef={form.fieldRef('durationMinutes')}
      />
      <NumberField
        label={labels.steps}
        unit={strings.units.steps}
        value={form.input.steps}
        onChangeText={(text) => form.setField('steps', text)}
        errorMessage={form.errors.steps}
        inputRef={form.fieldRef('steps')}
      />
    </QuickLogFormLayout>
  );
}
