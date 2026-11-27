import { NumberField } from '@/components/ui';
import { strings } from '@/i18n/es';

import type { WeightFormInput } from '../../domain/quickLogEntry';
import { validateWeight } from '../../domain/validators/weightValidator';
import { QuickLogFormLayout } from '../QuickLogFormLayout';
import { useQuickLogForm } from '../useQuickLogForm';

const INITIAL_INPUT: WeightFormInput = { weightKilograms: '' };

export function WeightForm(): React.JSX.Element {
  const labels = strings.forms.weight;
  const form = useQuickLogForm({
    kind: 'weight',
    initialInput: INITIAL_INPUT,
    validate: validateWeight,
    fieldOrder: ['weightKilograms'],
  });
  return (
    <QuickLogFormLayout title={labels.title} isSubmitting={form.isSubmitting} onSave={form.submit} onCancel={form.cancel}>
      <NumberField
        label={labels.weightKilograms}
        unit={strings.units.kilograms}
        value={form.input.weightKilograms}
        onChangeText={(text) => form.setField('weightKilograms', text)}
        errorMessage={form.errors.weightKilograms}
        inputRef={form.fieldRef('weightKilograms')}
      />
    </QuickLogFormLayout>
  );
}
