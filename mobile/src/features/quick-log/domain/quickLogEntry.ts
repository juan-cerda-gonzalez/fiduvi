export const QUICK_LOG_KINDS = ['meal', 'workout', 'water', 'weight', 'activity'] as const;
export type QuickLogKind = (typeof QUICK_LOG_KINDS)[number];

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const WORKOUT_TYPES = ['strength', 'cardio', 'mobility', 'other'] as const;
export type WorkoutType = (typeof WORKOUT_TYPES)[number];

export const ACTIVITY_TYPES = ['walk', 'run', 'cycling', 'sport', 'other'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const WATER_PRESETS_MILLILITERS = [250, 500, 750] as const;

export type MealValues = {
  readonly mealType: MealType;
  readonly description: string;
  readonly calories?: number;
  readonly proteinGrams?: number;
};

export type WorkoutValues = {
  readonly workoutType: WorkoutType;
  readonly durationMinutes: number;
  readonly notes?: string;
};

export type WaterValues = { readonly amountMilliliters: number };

export type WeightValues = { readonly weightKilograms: number };

export type ActivityValues = {
  readonly activityType: ActivityType;
  readonly durationMinutes: number;
  readonly steps?: number;
};

export type QuickLogValuesByKind = {
  readonly meal: MealValues;
  readonly workout: WorkoutValues;
  readonly water: WaterValues;
  readonly weight: WeightValues;
  readonly activity: ActivityValues;
};

export type QuickLogEntryOf<Kind extends QuickLogKind> = {
  readonly id: string;
  readonly kind: Kind;
  /** ISO 8601 timestamp. */
  readonly createdAt: string;
  readonly values: QuickLogValuesByKind[Kind];
};

/** A submitted quick log entry (discriminated by `kind`). Kept in memory for the session only. */
export type QuickLogEntry = { [Kind in QuickLogKind]: QuickLogEntryOf<Kind> }[QuickLogKind];

export type MealFormInput = {
  readonly mealType: MealType | null;
  readonly description: string;
  readonly calories: string;
  readonly proteinGrams: string;
};

export type WorkoutFormInput = {
  readonly workoutType: WorkoutType | null;
  readonly durationMinutes: string;
  readonly notes: string;
};

export type WaterFormInput = { readonly amountMilliliters: string };

export type WeightFormInput = { readonly weightKilograms: string };

export type ActivityFormInput = {
  readonly activityType: ActivityType | null;
  readonly durationMinutes: string;
  readonly steps: string;
};

export type FieldErrors<Input> = Partial<Record<keyof Input & string, string>>;

export type ValidationResult<Input, Values> =
  | { readonly ok: true; readonly values: Values }
  | { readonly ok: false; readonly errors: FieldErrors<Input> };
