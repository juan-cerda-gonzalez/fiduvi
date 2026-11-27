/**
 * Spanish user-facing strings. Components read them by typed property access, so a missing
 * key is a type error. Identifiers stay in English.
 */
export const strings = {
  common: {
    save: 'Guardar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    back: 'Volver',
    retry: 'Reintentar',
    loading: 'Cargando',
    comingSoon: 'Muy pronto',
  },
  tabs: {
    home: 'Hogar',
    training: 'Entrenar',
    nutrition: 'Nutrición',
    progress: 'Progreso',
  },
  register: {
    buttonLabel: 'Registrar',
    buttonHint: 'Abre el menú de registro rápido',
  },
  quickLogMenu: {
    title: 'Registrar',
    sessionCount: (count: number): string =>
      count === 1 ? '1 registro en esta sesión' : `${count} registros en esta sesión`,
    actions: {
      meal: 'Comida',
      workout: 'Entrenamiento',
      water: 'Agua',
      weight: 'Peso',
      activity: 'Actividad',
    },
    actionHint: (label: string): string => `Abre el formulario de ${label.toLowerCase()}`,
  },
  home: {
    settingsLink: 'Ajustes',
    noPetTitle: 'Aún no tienes mascota',
    noPetDescription: 'Crea y personaliza a tu Fidu para que te acompañe en tus hábitos.',
    configurePet: 'Configurar mascota',
    /** Phrase shown while the pet greets with each exercise. */
    exercisePhrases: {
      wave: '¡Hola! Qué bueno verte',
      jumpingJacks: '¡Saltos de tijera conmigo!',
      highKnees: '¡Rodillas arriba, vamos!',
      lateralRaises: '¡Brazos arriba, con energía!',
    },
    goTrain: '¡Vamos a entrenar!',
    goTrainHint: 'Abre el registro de entrenamiento',
    petHint: 'Toca a tu mascota para que te salude',
    editPet: 'Editar mascota',
  },
  petSetup: {
    title: 'Configurar mascota',
    sessionNotice: 'La mascota se guarda solo durante esta sesión',
    save: 'Guardar mascota',
  },
  sections: {
    training: {
      title: 'Entrenar',
      emptyTitle: 'Tus entrenamientos llegarán aquí',
      emptyDescription: 'Muy pronto podrás crear rutinas y registrar tus series.',
      emptyAction: 'Registrar entrenamiento',
      secondaryLink: 'Rutinas',
    },
    nutrition: {
      title: 'Nutrición',
      emptyTitle: 'Tu nutrición llegará aquí',
      emptyDescription: 'Muy pronto podrás seguir tus comidas y macronutrientes.',
      emptyAction: 'Registrar comida',
      secondaryLink: 'Historial de comidas',
    },
    progress: {
      title: 'Progreso',
      emptyTitle: 'Tu progreso llegará aquí',
      emptyDescription: 'Muy pronto verás tu peso, mediciones y estadísticas.',
      emptyAction: 'Registrar peso',
      secondaryLink: 'Mediciones',
    },
  },
  secondary: {
    settings: {
      title: 'Ajustes',
      emptyTitle: 'Ajustes en preparación',
      emptyDescription: 'Aquí podrás editar tus objetivos y tu mascota.',
    },
    routines: {
      title: 'Rutinas',
      emptyTitle: 'Aún no tienes rutinas',
      emptyDescription: 'Aquí podrás crear y organizar tus rutinas por día.',
    },
    mealHistory: {
      title: 'Historial de comidas',
      emptyTitle: 'Aún no hay comidas',
      emptyDescription: 'Aquí verás las comidas que registres.',
    },
    measurements: {
      title: 'Mediciones',
      emptyTitle: 'Aún no hay mediciones',
      emptyDescription: 'Aquí verás tu peso y medidas corporales.',
    },
  },
  forms: {
    sessionNotice: 'Los registros se guardan solo durante esta sesión',
    discardTitle: '¿Descartar este registro?',
    discardConfirm: 'Descartar',
    discardKeepEditing: 'Seguir editando',
    saved: 'Registro guardado',
    meal: {
      title: 'Registrar comida',
      mealType: 'Tipo de comida',
      mealTypes: { breakfast: 'Desayuno', lunch: 'Almuerzo', dinner: 'Cena', snack: 'Snack' },
      description: 'Descripción',
      descriptionPlaceholder: 'Ej.: Ensalada de pollo',
      calories: 'Calorías (opcional)',
      proteinGrams: 'Proteínas (opcional)',
    },
    workout: {
      title: 'Registrar entrenamiento',
      workoutType: 'Tipo de entrenamiento',
      workoutTypes: { strength: 'Fuerza', cardio: 'Cardio', mobility: 'Movilidad', other: 'Otro' },
      durationMinutes: 'Duración',
      notes: 'Notas (opcional)',
    },
    water: {
      title: 'Registrar agua',
      amountMilliliters: 'Cantidad',
      presets: 'Cantidades rápidas',
      presetLabel: (milliliters: number): string => `${milliliters} ml`,
    },
    weight: {
      title: 'Registrar peso',
      weightKilograms: 'Peso',
    },
    activity: {
      title: 'Registrar actividad',
      activityType: 'Tipo de actividad',
      activityTypes: {
        walk: 'Caminata',
        run: 'Carrera',
        cycling: 'Ciclismo',
        sport: 'Deporte',
        other: 'Otro',
      },
      durationMinutes: 'Duración',
      steps: 'Pasos (opcional)',
    },
  },
  units: {
    kilocalories: 'kcal',
    grams: 'g',
    minutes: 'min',
    milliliters: 'ml',
    kilograms: 'kg',
    steps: 'pasos',
  },
  validation: {
    chooseMealType: 'Elige el tipo de comida',
    enterDescription: 'Ingresa una descripción',
    descriptionTooLong: 'Usa como máximo 80 caracteres',
    caloriesRange: 'Ingresa calorías entre 0 y 5000 kcal',
    proteinRange: 'Ingresa proteínas entre 0 y 300 g',
    chooseWorkoutType: 'Elige el tipo de entrenamiento',
    enterDuration: 'Ingresa la duración',
    durationRange: 'Ingresa una duración entre 1 y 600 min',
    notesTooLong: 'Usa como máximo 200 caracteres',
    enterWater: 'Ingresa la cantidad de agua',
    waterRange: 'Ingresa una cantidad entre 50 y 5000 ml',
    enterWeight: 'Ingresa tu peso',
    weightRange: 'Ingresa un peso entre 20 y 400 kg',
    chooseActivityType: 'Elige el tipo de actividad',
    stepsRange: 'Ingresa pasos entre 0 y 100000',
    notANumber: 'Ingresa un número válido',
    notAnInteger: 'Ingresa un número entero',
    oneDecimalMax: 'Usa como máximo 1 decimal',
  },
  metric: {
    withTarget: (label: string, value: string, target: string): string =>
      `${label}: ${value} de ${target}`,
    withoutTarget: (label: string, value: string): string => `${label}: ${value}`,
  },
  errors: {
    title: 'Algo salió mal',
    message: 'No pudimos mostrar esta pantalla. Inténtalo de nuevo.',
  },
} as const;

export type Strings = typeof strings;
