import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

// Each suite loads the whole route tree through renderRouter; under a full parallel run its first
// test can exceed the default 30 s (see jest.config.js), so these suites get a longer limit.
jest.setTimeout(90000);

// `renderRouter` waits on internal timers, so fake timers hang it. The rotation interval is
// shortened instead (real timers); the 6 s value itself is asserted in `exerciseSequence.test.ts`.
jest.mock('@/features/pet-profile/exerciseSequence', () => ({
  ...jest.requireActual<typeof import('@/features/pet-profile/exerciseSequence')>('@/features/pet-profile/exerciseSequence'),
  EXERCISE_ROTATION_MS: 50,
}));

jest.mock('@/features/pet/rendering/PetCanvas', () => {
  const { View: MockView } = jest.requireActual<typeof import('react-native')>('react-native');
  return { PetCanvas: () => <MockView testID="pet-canvas" /> };
});

jest.mock('@/utils/haptics', () => ({ playLightHaptic: jest.fn(() => Promise.resolve()) }));

describe('Hogar exercise greetings', () => {
  it('advance to the next exercise on a timer while Hogar shows the pet', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Configurar mascota' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar mascota' }));
    await waitFor(() => expect(screen.getByText('¡Saltos de tijera conmigo!')).toBeTruthy());
  });
});
