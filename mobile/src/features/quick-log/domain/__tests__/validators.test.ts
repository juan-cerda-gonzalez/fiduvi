import { validateActivity } from '../validators/activityValidator';
import { validateMeal } from '../validators/mealValidator';
import { validateWater } from '../validators/waterValidator';
import { validateWeight } from '../validators/weightValidator';
import { validateWorkout } from '../validators/workoutValidator';

const VALID_MEAL = { mealType: 'lunch', description: 'Ensalada', calories: '', proteinGrams: '' } as const;
const VALID_WORKOUT = { workoutType: 'strength', durationMinutes: '45', notes: '' } as const;
const VALID_ACTIVITY = { activityType: 'walk', durationMinutes: '30', steps: '' } as const;

describe('validateMeal', () => {
  it('accepts the spec example: trimmed description, empty calories, comma protein', () => {
    expect(
      validateMeal({ mealType: 'lunch', description: ' Ensalada de pollo ', calories: '', proteinGrams: '32,5' }),
    ).toEqual({
      ok: true,
      values: { mealType: 'lunch', description: 'Ensalada de pollo', proteinGrams: 32.5 },
    });
  });

  it('stores calories when given', () => {
    const result = validateMeal({ ...VALID_MEAL, calories: '650' });
    expect(result).toEqual({ ok: true, values: expect.objectContaining({ calories: 650 }) });
  });

  it.each([
    [{ ...VALID_MEAL, mealType: null }, 'mealType', 'Elige el tipo de comida'],
    [{ ...VALID_MEAL, description: '   ' }, 'description', 'Ingresa una descripción'],
    [{ ...VALID_MEAL, description: 'a'.repeat(81) }, 'description', 'Usa como máximo 80 caracteres'],
    [{ ...VALID_MEAL, calories: '5001' }, 'calories', 'Ingresa calorías entre 0 y 5000 kcal'],
    [{ ...VALID_MEAL, calories: '12.5' }, 'calories', 'Ingresa un número entero'],
    [{ ...VALID_MEAL, calories: 'abc' }, 'calories', 'Ingresa un número válido'],
    [{ ...VALID_MEAL, proteinGrams: '300.1' }, 'proteinGrams', 'Ingresa proteínas entre 0 y 300 g'],
    [{ ...VALID_MEAL, proteinGrams: '20.25' }, 'proteinGrams', 'Usa como máximo 1 decimal'],
  ])('rejects %j on %s', (input, field, message) => {
    expect(validateMeal(input)).toEqual({ ok: false, errors: { [field]: message } });
  });

  it('accepts the boundaries: 80 characters, 0 and 5000 kcal, 0 and 300 g', () => {
    expect(validateMeal({ ...VALID_MEAL, description: 'a'.repeat(80), calories: '0', proteinGrams: '0' }).ok).toBe(true);
    expect(validateMeal({ ...VALID_MEAL, calories: '5000', proteinGrams: '300' }).ok).toBe(true);
  });

  it('reports every invalid field at once', () => {
    const result = validateMeal({ mealType: null, description: '', calories: '', proteinGrams: '' });
    expect(result.ok).toBe(false);
    expect(Object.keys(result.ok ? {} : result.errors).sort()).toEqual(['description', 'mealType']);
  });
});

describe('validateWorkout', () => {
  it('accepts a valid workout without notes', () => {
    expect(validateWorkout(VALID_WORKOUT)).toEqual({
      ok: true,
      values: { workoutType: 'strength', durationMinutes: 45 },
    });
  });

  it('keeps trimmed notes', () => {
    expect(validateWorkout({ ...VALID_WORKOUT, notes: ' Piernas ' })).toEqual({
      ok: true,
      values: { workoutType: 'strength', durationMinutes: 45, notes: 'Piernas' },
    });
  });

  it.each([
    [{ ...VALID_WORKOUT, workoutType: null }, 'workoutType', 'Elige el tipo de entrenamiento'],
    [{ ...VALID_WORKOUT, durationMinutes: '' }, 'durationMinutes', 'Ingresa la duración'],
    [{ ...VALID_WORKOUT, durationMinutes: '0' }, 'durationMinutes', 'Ingresa una duración entre 1 y 600 min'],
    [{ ...VALID_WORKOUT, durationMinutes: '601' }, 'durationMinutes', 'Ingresa una duración entre 1 y 600 min'],
    [{ ...VALID_WORKOUT, durationMinutes: '30,5' }, 'durationMinutes', 'Ingresa un número entero'],
    [{ ...VALID_WORKOUT, notes: 'a'.repeat(201) }, 'notes', 'Usa como máximo 200 caracteres'],
  ])('rejects %j on %s', (input, field, message) => {
    expect(validateWorkout(input)).toEqual({ ok: false, errors: { [field]: message } });
  });
});

describe('validateWater', () => {
  it.each([
    ['50', 50],
    ['250', 250],
    ['5000', 5000],
  ])('accepts %p ml', (text, amount) => {
    expect(validateWater({ amountMilliliters: text })).toEqual({ ok: true, values: { amountMilliliters: amount } });
  });

  it.each([
    ['', 'Ingresa la cantidad de agua'],
    ['49', 'Ingresa una cantidad entre 50 y 5000 ml'],
    ['5001', 'Ingresa una cantidad entre 50 y 5000 ml'],
    ['250.5', 'Ingresa un número entero'],
  ])('rejects %p', (text, message) => {
    expect(validateWater({ amountMilliliters: text })).toEqual({
      ok: false,
      errors: { amountMilliliters: message },
    });
  });
});

describe('validateWeight', () => {
  it('accepts 72.4 kg and the boundaries 20 and 400', () => {
    expect(validateWeight({ weightKilograms: '72.4' })).toEqual({ ok: true, values: { weightKilograms: 72.4 } });
    expect(validateWeight({ weightKilograms: '20' }).ok).toBe(true);
    expect(validateWeight({ weightKilograms: '400' }).ok).toBe(true);
  });

  it.each([
    ['', 'Ingresa tu peso'],
    ['19.9', 'Ingresa un peso entre 20 y 400 kg'],
    ['400.1', 'Ingresa un peso entre 20 y 400 kg'],
    ['70.25', 'Usa como máximo 1 decimal'],
    ['setenta', 'Ingresa un número válido'],
  ])('rejects %p', (text, message) => {
    expect(validateWeight({ weightKilograms: text })).toEqual({
      ok: false,
      errors: { weightKilograms: message },
    });
  });
});

describe('validateActivity', () => {
  it('accepts a valid activity and stores steps when given', () => {
    expect(validateActivity({ ...VALID_ACTIVITY, steps: '4500' })).toEqual({
      ok: true,
      values: { activityType: 'walk', durationMinutes: 30, steps: 4500 },
    });
  });

  it('reports only the missing activity type (spec example)', () => {
    expect(validateActivity({ activityType: null, durationMinutes: '30', steps: '' })).toEqual({
      ok: false,
      errors: { activityType: 'Elige el tipo de actividad' },
    });
  });

  it.each([
    [{ ...VALID_ACTIVITY, durationMinutes: '' }, 'durationMinutes', 'Ingresa la duración'],
    [{ ...VALID_ACTIVITY, steps: '100001' }, 'steps', 'Ingresa pasos entre 0 y 100000'],
    [{ ...VALID_ACTIVITY, steps: '10.5' }, 'steps', 'Ingresa un número entero'],
  ])('rejects %j on %s', (input, field, message) => {
    expect(validateActivity(input)).toEqual({ ok: false, errors: { [field]: message } });
  });
});

describe('integer fields with Spanish thousands separators', () => {
  it('accepts "1.500" calories as 1500', () => {
    const result = validateMeal({ ...VALID_MEAL, calories: '1.500' });
    expect(result.ok && result.values.calories).toBe(1500);
  });

  it('accepts "10.000" steps as 10000', () => {
    const result = validateActivity({ ...VALID_ACTIVITY, steps: '10.000' });
    expect(result.ok && result.values.steps).toBe(10000);
  });

  it('still rejects "1.5" and "1,500" calories as non-integers', () => {
    expect(validateMeal({ ...VALID_MEAL, calories: '1.5' })).toMatchObject({
      ok: false,
      errors: { calories: 'Ingresa un número entero' },
    });
    expect(validateMeal({ ...VALID_MEAL, calories: '1,500' })).toMatchObject({
      ok: false,
      errors: { calories: 'Ingresa un número entero' },
    });
  });

  it('keeps the range check after grouping: "6.000" calories is out of range', () => {
    const result = validateMeal({ ...VALID_MEAL, calories: '6.000' });
    expect(result.ok).toBe(false);
  });
});
