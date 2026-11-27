import { ChipSelector, NumberField, TextField } from '@/components/ui';
import { strings } from '@/i18n/es';

import { MEAL_TYPES } from '../../domain/quickLogEntry';
import type { MealFormInput } from '../../domain/quickLogEntry';
import { validateMeal } from '../../domain/validators/mealValidator';
import { QuickLogFormLayout } from '../QuickLogFormLayout';
import { useQuickLogForm } from '../useQuickLogForm';

const INITIAL_INPUT: MealFormInput = { mealType: null, description: '', calories: '', proteinGrams: '' };
const MEAL_TYPE_OPTIONS = MEAL_TYPES.map((value) => ({ value, label: strings.forms.meal.mealTypes[value] }));

export function MealForm(): React.JSX.Element {
  const labels = strings.forms.meal;
  const form = useQuickLogForm({
    kind: 'meal',
    initialInput: INITIAL_INPUT,
    validate: validateMeal,
    fieldOrder: ['mealType', 'description', 'calories', 'proteinGrams'],
  });
  return (
    <QuickLogFormLayout title={labels.title} isSubmitting={form.isSubmitting} onSave={form.submit} onCancel={form.cancel}>
      <ChipSelector
        label={labels.mealType}
        options={MEAL_TYPE_OPTIONS}
        selectedValue={form.input.mealType}
        onSelect={(value) => form.setField('mealType', value)}
        errorMessage={form.errors.mealType}
        containerRef={form.fieldRef('mealType')}
      />
      <TextField
        label={labels.description}
        placeholder={labels.descriptionPlaceholder}
        value={form.input.description}
        onChangeText={(text) => form.setField('description', text)}
        errorMessage={form.errors.description}
        maxLength={120}
        inputRef={form.fieldRef('description')}
      />
      <NumberField
        label={labels.calories}
        unit={strings.units.kilocalories}
        value={form.input.calories}
        onChangeText={(text) => form.setField('calories', text)}
        errorMessage={form.errors.calories}
        inputRef={form.fieldRef('calories')}
      />
      <NumberField
        label={labels.proteinGrams}
        unit={strings.units.grams}
        value={form.input.proteinGrams}
        onChangeText={(text) => form.setField('proteinGrams', text)}
        errorMessage={form.errors.proteinGrams}
        inputRef={form.fieldRef('proteinGrams')}
      />
    </QuickLogFormLayout>
  );
}
