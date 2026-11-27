import { fireEvent, renderRouter, screen, testRouter, within } from 'expo-router/testing-library';

import { AccessibilityInfo } from 'react-native';

import { playLightHaptic } from '@/utils/haptics';

// Each suite loads the whole route tree through renderRouter; under a full parallel run its first
// test can exceed the default 30 s (see jest.config.js), so these suites get a longer limit.
jest.setTimeout(90000);

// The 3D canvas needs a GL context that Jest does not provide; the pet module has its own tests.
// The mock exposes the props it receives: body color (hint), animation props (value) and the tap.
jest.mock('@/features/pet/rendering/PetCanvas', () => {
  const { Pressable: MockPressable } = jest.requireActual<typeof import('react-native')>('react-native');
  type MockCanvasProps = {
    config: { bodyColor: string };
    animated?: boolean;
    greetingKey?: number;
    exercise?: string;
    onPetPress?: () => void;
  };
  return {
    PetCanvas: ({ config, animated = false, greetingKey, exercise, onPetPress }: MockCanvasProps) => (
      <MockPressable
        testID="pet-canvas"
        accessibilityHint={config.bodyColor}
        accessibilityValue={{ text: `animated=${animated} greetingKey=${greetingKey ?? 'none'} exercise=${exercise ?? 'none'}` }}
        onPress={onPetPress}
      />
    ),
  };
});

jest.mock('@/utils/haptics', () => ({ playLightHaptic: jest.fn(() => Promise.resolve()) }));

const CORAL_HEX = '#FF6B6B';

// The diagnostics screen uses Gesture Handler 3, which calls `isSharedValue` on the Reanimated mock
// that `renderRouter` installs; that mock lacks it. This suite only checks the route is reachable.
jest.mock('@/features/pet/diagnostics/PetGlbDiagnosticsScreen', () => {
  const { View: MockView } = jest.requireActual<typeof import('react-native')>('react-native');
  return { PetGlbDiagnosticsScreen: () => <MockView testID="pet-diagnostics-screen" /> };
});

const APP_DIR = './src/app';

function activeTabLabel(): string | undefined {
  return screen
    .getAllByRole('tab')
    .find((tab) => tab.props.accessibilityState?.selected === true)?.props.accessibilityLabel;
}

describe('main navigation', () => {
  it('opens on the Hogar tab with the four tabs in order', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    expect(screen).toHavePathname('/');
    expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual([
      'Hogar',
      'Entrenar',
      'Nutrición',
      'Progreso',
    ]);
    expect(activeTabLabel()).toBe('Hogar');
  });

  it.each([
    ['Entrenar', '/training'],
    ['Nutrición', '/nutrition'],
    ['Progreso', '/progress'],
    ['Hogar', '/'],
  ])('switches to %s at %s', async (label, pathname) => {
    await renderRouter(APP_DIR, { initialUrl: label === 'Hogar' ? '/progress' : '/' });
    await fireEvent.press(screen.getByRole('tab', { name: label }));
    expect(screen).toHavePathname(pathname);
    expect(activeTabLabel()).toBe(label);
  });

  it('keeps a single tab navigator while switching tabs repeatedly', async () => {
    const { getRouterState } = await renderRouter(APP_DIR, { initialUrl: '/' });
    for (const label of ['Entrenar', 'Nutrición', 'Progreso', 'Hogar', 'Entrenar']) {
      await fireEvent.press(screen.getByRole('tab', { name: label }));
    }
    expect(screen).toHavePathname('/training');
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    const rootStack = getRouterState()?.routes[0]?.state;
    expect(rootStack?.routes.map((route) => route.name)).toEqual(['(tabs)']);
    const tabsState = rootStack?.routes[0]?.state;
    expect(tabsState?.routes.map((route) => route.name)).toEqual(['index', 'training', 'nutrition', 'progress']);
  });

  it.each([
    ['Entrenar', 'Rutinas', '/training/routines', '/training'],
    ['Nutrición', 'Historial de comidas', '/nutrition/history', '/nutrition'],
    ['Progreso', 'Mediciones', '/progress/measurements', '/progress'],
    ['Hogar', 'Ajustes', '/settings', '/'],
  ])('opens the %s secondary screen %s and returns to the tab', async (tab, link, secondaryPath, tabPath) => {
    await renderRouter(APP_DIR, { initialUrl: tabPath });
    await fireEvent.press(screen.getByRole('link', { name: link }));
    expect(screen).toHavePathname(secondaryPath);
    expect(screen.getByRole('header', { name: link })).toBeTruthy();
    await testRouter.back(tabPath);
    expect(activeTabLabel()).toBe(tab);
  });

  it('resolves /training to the tab and /training/routines to the secondary screen', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/training/routines' });
    expect(screen).toHavePathname('/training/routines');
    expect(screen.getByRole('header', { name: 'Rutinas' })).toBeTruthy();
  });

  it('hides the register button on secondary screens', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/settings' });
    expect(screen.queryByRole('button', { name: 'Registrar' })).toBeNull();
  });

  it.each(['/settings', '/pet-setup', '/nutrition/history'])(
    'returns to Hogar from the back control of %s when there is no previous screen',
    async (path) => {
      await renderRouter(APP_DIR, { initialUrl: path });
      await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
      expect(screen).toHavePathname('/');
    },
  );

  it('keeps the /pet-diagnostics route reachable', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/pet-diagnostics' });
    expect(screen).toHavePathname('/pet-diagnostics');
    expect(screen.getByTestId('pet-diagnostics-screen')).toBeTruthy();
  });
});

/** From Hogar without a pet: opens the setup screen, picks Coral and saves. */
async function configureCoralPet(): Promise<void> {
  await fireEvent.press(screen.getByRole('button', { name: 'Configurar mascota' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Body Coral color' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar mascota' }));
}

describe('Hogar tab', () => {
  it('shows the no-pet state without canvas or customization panel', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    expect(screen.getByText('Aún no tienes mascota')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Configurar mascota' })).toBeTruthy();
    expect(screen.queryByTestId('pet-canvas')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Fox species' })).toBeNull();
  });

  it('opens the pet setup screen from "Configurar mascota"', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Configurar mascota' }));
    expect(screen).toHavePathname('/pet-setup');
  });

  it('shows the saved pet with the greeting and the edit link, without the panel', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    expect(screen).toHavePathname('/');
    expect(screen.getByTestId('pet-canvas').props.accessibilityHint).toBe(CORAL_HEX);
    expect(screen.getByText('¡Hola! Qué bueno verte')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Editar mascota' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Fox species' })).toBeNull();
    expect(screen.queryByText('Aún no tienes mascota')).toBeNull();
  });

  it('overlays the greeting bubble on the pet area without blocking taps on the pet', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    const petArea = screen.getByTestId('home-pet-area');
    const overlay = within(petArea).getByTestId('home-greeting-overlay');
    expect(overlay.props.pointerEvents).toBe('none');
    // The phrase changes every 6 s: a live region would announce it forever.
    expect(overlay.props.accessibilityLiveRegion).toBeUndefined();
    expect(within(overlay).getByText('¡Hola! Qué bueno verte')).toBeTruthy();
    expect(within(petArea).getByTestId('pet-canvas')).toBeTruthy();
  });

  it('unmounts the canvas while another tab is focused and shows the same pet on return', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    await fireEvent.press(screen.getByRole('tab', { name: 'Progreso' }));
    expect(screen.queryByTestId('pet-canvas', { includeHiddenElements: true })).toBeNull();
    // The bubble goes with the canvas: it must not point at an empty pet area.
    expect(screen.queryByTestId('home-greeting-overlay', { includeHiddenElements: true })).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Hogar' }));
    expect(screen.getByTestId('pet-canvas').props.accessibilityHint).toBe(CORAL_HEX);
  });

  it('animates the pet on Hogar but not in the setup preview', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Configurar mascota' }));
    expect(screen.getByTestId('pet-canvas').props.accessibilityValue.text).toBe('animated=false greetingKey=none exercise=none');
    await fireEvent.press(screen.getByRole('button', { name: 'Body Coral color' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar mascota' }));
    expect(screen.getByTestId('pet-canvas').props.accessibilityValue.text).toBe('animated=true greetingKey=0 exercise=wave');
  });

  it('plays one haptic on the first greeting of the Hogar screen', async () => {
    jest.mocked(playLightHaptic).mockClear();
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    expect(playLightHaptic).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('tab', { name: 'Progreso' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Hogar' }));
    expect(playLightHaptic).toHaveBeenCalledTimes(1);
  });

  it('starts the next exercise with its phrase and vibrates when the pet is tapped', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    jest.mocked(playLightHaptic).mockClear();
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    await fireEvent.press(screen.getByTestId('pet-canvas'));
    expect(screen.getByTestId('pet-canvas').props.accessibilityValue.text).toBe('animated=true greetingKey=1 exercise=jumpingJacks');
    expect(screen.getByText('¡Saltos de tijera conmigo!')).toBeTruthy();
    expect(screen.queryByText('¡Hola! Qué bueno verte')).toBeNull();
    expect(playLightHaptic).toHaveBeenCalledTimes(1);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('¡Saltos de tijera conmigo!');
  });

  it('opens the workout form from "¡Vamos a entrenar!"', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    await fireEvent.press(screen.getByRole('button', { name: '¡Vamos a entrenar!' }));
    expect(screen).toHavePathname('/log/workout');
  });

  it('shows the dev-only diagnostics link in development', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    expect(screen.getByRole('button', { name: 'Open GLB diagnostics' })).toBeTruthy();
  });
});

describe('pet setup screen', () => {
  it('shows the preview, the panel, the notice and the save button, without the tab bar', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Configurar mascota' }));
    expect(screen.getByRole('header', { name: 'Configurar mascota' })).toBeTruthy();
    expect(screen.getByTestId('pet-canvas')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Fox species' })).toBeTruthy();
    expect(screen.getByText('La mascota se guarda solo durante esta sesión')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar mascota' })).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Registrar' })).toBeNull();
  });

  it('renders a single canvas while it is open over Hogar', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    await fireEvent.press(screen.getByRole('link', { name: 'Editar mascota' }));
    expect(screen.getAllByTestId('pet-canvas', { includeHiddenElements: true })).toHaveLength(1);
  });

  it('starts from the saved pet when editing', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    await fireEvent.press(screen.getByRole('link', { name: 'Editar mascota' }));
    expect(screen).toHavePathname('/pet-setup');
    expect(
      screen.getByRole('button', { name: 'Body Coral color' }).props.accessibilityState.selected,
    ).toBe(true);
  });

  it('discards unsaved changes when leaving with the back control', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await configureCoralPet();
    await fireEvent.press(screen.getByRole('link', { name: 'Editar mascota' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Body Green color' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
    expect(screen).toHavePathname('/');
    expect(screen.getByTestId('pet-canvas').props.accessibilityHint).toBe(CORAL_HEX);
  });
});

describe('section screens', () => {
  it.each([
    ['/training', 'Entrenar', 'Tus entrenamientos llegarán aquí', 'Rutinas'],
    ['/nutrition', 'Nutrición', 'Tu nutrición llegará aquí', 'Historial de comidas'],
    ['/progress', 'Progreso', 'Tu progreso llegará aquí', 'Mediciones'],
  ])('%s shows its title, empty state and secondary link', async (path, title, emptyTitle, link) => {
    await renderRouter(APP_DIR, { initialUrl: path });
    const main = screen.getByTestId(`section-screen-${path.slice(1)}`);
    expect(within(main).getByRole('header', { name: title })).toBeTruthy();
    expect(within(main).getByText(emptyTitle)).toBeTruthy();
    expect(within(main).getByRole('link', { name: link })).toBeTruthy();
  });

  it.each([
    ['/training', 'Registrar entrenamiento', '/log/workout'],
    ['/nutrition', 'Registrar comida', '/log/meal'],
    ['/progress', 'Registrar peso', '/log/weight'],
  ])('%s empty state action opens %s', async (path, action, formPath) => {
    await renderRouter(APP_DIR, { initialUrl: path });
    await fireEvent.press(screen.getByRole('button', { name: action }));
    expect(screen).toHavePathname(formPath);
  });
});
