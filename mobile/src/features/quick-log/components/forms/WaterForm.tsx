import { ChipSelector, NumberField } from '@/components/ui';
import { strings } from '@/i18n/es';

import { WATER_PRESETS_MILLILITERS } from '../../domain/quickLogEntry';
import type { WaterFormInput } from '../../domain/quickLogEntry';
import { validateWater } from '../../domain/validators/waterValidator';
import { QuickLogFormLayout } from '../QuickLogFormLayout';
import { useQuickLogForm } from '../useQuickLogForm';

const INITIAL_INPUT: WaterFormInput = { amountMilliliters: '' };
const PRESET_OPTIONS = WATER_PRESETS_MILLILITERS.map((milliliters) => ({
  value: String(milliliters),
  label: strings.forms.water.presetLabel(milliliters),
}));

export function WaterForm(): React.JSX.Element {
  const labels = strings.forms.water;
  const form = useQuickLogForm({
    kind: 'water',
    initialInput: INITIAL_INPUT,
    validate: validateWater,
    fieldOrder: ['amountMilliliters'],
  });
  const amount = form.input.amountMilliliters.trim();
  const selectedPreset = PRESET_OPTIONS.some((option) => option.value === amount) ? amount : null;
  return (
    <QuickLogFormLayout title={labels.title} isSubmitting={form.isSubmitting} onSave={form.submit} onCancel={form.cancel}>
      <ChipSelector
        label={labels.presets}
        options={PRESET_OPTIONS}
        selectedValue={selectedPreset}
        onSelect={(value) => form.setField('amountMilliliters', value)}
      />
      <NumberField
        label={labels.amountMilliliters}
        unit={strings.units.milliliters}
        value={form.input.amountMilliliters}
        onChangeText={(text) => form.setField('amountMilliliters', text)}
        errorMessage={form.errors.amountMilliliters}
        inputRef={form.fieldRef('amountMilliliters')}
      />
    </QuickLogFormLayout>
  );
}
