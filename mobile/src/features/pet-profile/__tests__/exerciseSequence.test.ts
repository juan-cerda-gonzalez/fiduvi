import { strings } from '@/i18n/es';

import { EXERCISE_ROTATION_MS, exerciseAtStep } from '../exerciseSequence';

describe('exercise sequence', () => {
  it('greets with wave, jumping jacks, high knees and lateral raises, then repeats', () => {
    expect([0, 1, 2, 3, 4, 5].map(exerciseAtStep)).toEqual([
      'wave',
      'jumpingJacks',
      'highKnees',
      'lateralRaises',
      'wave',
      'jumpingJacks',
    ]);
  });

  it('advances every 6 seconds', () => {
    expect(EXERCISE_ROTATION_MS).toBe(6000);
  });

  it('has a phrase for every exercise', () => {
    expect(strings.home.exercisePhrases).toEqual({
      wave: '¡Hola! Qué bueno verte',
      jumpingJacks: '¡Saltos de tijera conmigo!',
      highKnees: '¡Rodillas arriba, vamos!',
      lateralRaises: '¡Brazos arriba, con energía!',
    });
  });
});
