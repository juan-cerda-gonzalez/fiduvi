import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { validateMeal } from '../../domain/validators/mealValidator';
import type { MealFormInput } from '../../domain/quickLogEntry';
import { validateWater } from '../../domain/validators/waterValidator';
import { QuickLogProvider, useQuickLog } from '../../state/QuickLogProvider';
import { useQuickLogForm } from '../useQuickLogForm';

const mockBack = jest.fn();
const mockDisablePrevention = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canGoBack: () => true, replace: jest.fn() },
  usePreventRemove: () => mockDisablePrevention,
}));

function useWaterFormWithLog() {
  return {
    form: useQuickLogForm({
      kind: 'water',
      initialInput: { amountMilliliters: '' },
      validate: validateWater,
      fieldOrder: ['amountMilliliters'],
    }),
    log: useQuickLog(),
  };
}

async function renderWaterForm() {
  return renderHook(useWaterFormWithLog, {
    wrapper: ({ children }) => <QuickLogProvider>{children}</QuickLogProvider>,
  });
}

beforeEach(() => {
  mockBack.mockClear();
  mockDisablePrevention.mockClear();
});

describe('useQuickLogForm', () => {
  it('adds exactly one entry when submit is called twice before a re-render (double tap)', async () => {
    const { result } = await renderWaterForm();
    await act(async () => {
      result.current.form.setField('amountMilliliters', '500');
    });
    await act(async () => {
      result.current.form.submit();
      result.current.form.submit();
    });
    expect(result.current.log.entries).toHaveLength(1);
    expect(result.current.log.entries[0]).toEqual(
      expect.objectContaining({ kind: 'water', values: { amountMilliliters: 500 } }),
    );
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('keeps both values when two fields change before a re-render', async () => {
    const initialInput: MealFormInput = { mealType: null, description: '', calories: '', proteinGrams: '' };
    const { result } = await renderHook(
      () =>
        useQuickLogForm({
          kind: 'meal',
          initialInput,
          validate: validateMeal,
          fieldOrder: ['mealType', 'description', 'calories', 'proteinGrams'],
        }),
      { wrapper: ({ children }) => <QuickLogProvider>{children}</QuickLogProvider> },
    );
    await act(async () => {
      result.current.setField('mealType', 'lunch');
      result.current.setField('description', 'Avena');
    });
    expect(result.current.input).toEqual({ ...initialInput, mealType: 'lunch', description: 'Avena' });
  });

  it('disables the leave prevention before leaving after a valid submit', async () => {
    const { result } = await renderWaterForm();
    await act(async () => {
      result.current.form.setField('amountMilliliters', '250');
    });
    await act(async () => {
      result.current.form.submit();
    });
    expect(mockDisablePrevention).toHaveBeenCalledTimes(1);
    expect(mockDisablePrevention.mock.invocationCallOrder[0]).toBeLessThan(mockBack.mock.invocationCallOrder[0]);
  });

  it('stays usable after an invalid submit when sendAccessibilityEvent is missing (react-native-web)', async () => {
    const original = AccessibilityInfo.sendAccessibilityEvent;
    Object.defineProperty(AccessibilityInfo, 'sendAccessibilityEvent', { value: undefined, configurable: true });
    try {
      const { result } = await renderWaterForm();
      result.current.form.fieldRef('amountMilliliters')({} as never);
      await act(async () => {
        result.current.form.submit();
      });
      expect(result.current.form.isSubmitting).toBe(false);
      await act(async () => {
        result.current.form.setField('amountMilliliters', '300');
      });
      await act(async () => {
        result.current.form.submit();
      });
      expect(result.current.log.entries).toHaveLength(1);
    } finally {
      Object.defineProperty(AccessibilityInfo, 'sendAccessibilityEvent', { value: original, configurable: true });
    }
  });

  it('keeps the form and allows a new submit after an invalid one', async () => {
    const { result } = await renderWaterForm();
    await act(async () => {
      result.current.form.submit();
    });
    expect(result.current.form.errors).toEqual({ amountMilliliters: 'Ingresa la cantidad de agua' });
    expect(result.current.form.isSubmitting).toBe(false);
    expect(mockBack).not.toHaveBeenCalled();

    await act(async () => {
      result.current.form.setField('amountMilliliters', '300');
    });
    expect(result.current.form.errors).toEqual({});
    await act(async () => {
      result.current.form.submit();
    });
    expect(result.current.log.entries).toHaveLength(1);
  });
});
