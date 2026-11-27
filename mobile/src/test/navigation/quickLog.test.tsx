import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AccessibilityInfo, Alert } from 'react-native';
import type { AlertButton } from 'react-native';

// Each suite loads the whole route tree through renderRouter; under a full parallel run its first
// test can exceed the default 30 s (see jest.config.js), so these suites get a longer limit.
jest.setTimeout(90000);

jest.mock('@/features/pet/rendering/PetCanvas', () => {
  const { View: MockView } = jest.requireActual<typeof import('react-native')>('react-native');
  return { PetCanvas: () => <MockView testID="pet-canvas" /> };
});

const APP_DIR = './src/app';
const MENU_ACTIONS = ['Comida', 'Entrenamiento', 'Agua', 'Peso', 'Actividad'];

async function openMenu(): Promise<void> {
  await fireEvent.press(screen.getByRole('button', { name: 'Registrar' }));
}

async function openForm(action: string): Promise<void> {
  await openMenu();
  await fireEvent.press(screen.getByRole('button', { name: action }));
  // The form opens when the sheet has closed (iOS onDismiss, otherwise a fallback timer).
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
}

function lastAlertButtons(): AlertButton[] {
  const calls = jest.mocked(Alert.alert).mock.calls;
  return calls[calls.length - 1]?.[2] ?? [];
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
  jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('quick log menu', () => {
  it('lists the five actions in order with the session count', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await openMenu();
    expect(screen.getByRole('header', { name: 'Registrar' })).toBeTruthy();
    const actions = screen
      .getAllByRole('button')
      .map((button) => button.props.accessibilityLabel)
      .filter((label) => MENU_ACTIONS.includes(label));
    expect(actions).toEqual(MENU_ACTIONS);
    expect(screen.getByText('0 registros en esta sesión')).toBeTruthy();
  });

  it.each([
    ['Comida', '/log/meal'],
    ['Entrenamiento', '/log/workout'],
    ['Agua', '/log/water'],
    ['Peso', '/log/weight'],
    ['Actividad', '/log/activity'],
  ])('opens the %s form at %s and closes the menu', async (action, path) => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await openForm(action);
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    expect(screen).toHavePathname(path);
    expect(screen.queryByRole('header', { name: 'Registrar' })).toBeNull();
  });

  it.each([
    ['the close control', () => fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }))],
    [
      'the backdrop',
      () => fireEvent.press(screen.getByTestId('app-modal-backdrop', { includeHiddenElements: true })),
    ],
    ['the Android back button', () => fireEvent(screen.getByTestId('app-modal'), 'requestClose')],
  ])('closes from %s without navigating', async (_exit, close) => {
    await renderRouter(APP_DIR, { initialUrl: '/progress' });
    await openMenu();
    await close();
    expect(screen.queryByRole('header', { name: 'Registrar' })).toBeNull();
    expect(screen).toHavePathname('/progress');
  });
});

describe('quick log forms', () => {
  it.each([
    ['/log/meal', 'Registrar comida'],
    ['/log/workout', 'Registrar entrenamiento'],
    ['/log/water', 'Registrar agua'],
    ['/log/weight', 'Registrar peso'],
    ['/log/activity', 'Registrar actividad'],
  ])('%s shows title, save, cancel and the session notice, without the tab bar', async (path, title) => {
    await renderRouter(APP_DIR, { initialUrl: path });
    expect(screen.getByRole('header', { name: title })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
    expect(screen.getByText('Los registros se guardan solo durante esta sesión')).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('keeps an invalid form open, shows the error and focuses the first invalid field', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await openForm('Peso');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen).toHavePathname('/log/weight');
    expect(screen.getByText('Ingresa tu peso')).toBeTruthy();
    expect(AccessibilityInfo.sendAccessibilityEvent).toHaveBeenCalledWith(expect.anything(), 'focus');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await openMenu();
    expect(screen.getByText('0 registros en esta sesión')).toBeTruthy();
  });

  it('saves a valid entry, returns to the origin tab and announces the banner for 4 seconds', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await openForm('Agua');
    await fireEvent.press(screen.getByRole('button', { name: '250 ml' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen).toHavePathname('/');
    expect(screen.getByText('Registro guardado')).toBeTruthy();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledTimes(1);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Registro guardado');
    // Announced once: the banner itself must not be an alert or live region too.
    const banner = screen.getByTestId('saved-banner');
    expect(banner.props.accessibilityRole).toBeUndefined();
    expect(banner.props.accessibilityLiveRegion).toBeUndefined();
    await act(async () => {
      jest.advanceTimersByTime(4000);
    });
    expect(screen.queryByText('Registro guardado')).toBeNull();
    await openMenu();
    expect(screen.getByText('1 registro en esta sesión')).toBeTruthy();
  });

  it.each([
    [
      'Comida',
      async () => {
        await fireEvent.press(screen.getByRole('button', { name: 'Almuerzo' }));
        await fireEvent.changeText(screen.getByLabelText('Descripción'), 'Ensalada de pollo');
        await fireEvent.changeText(screen.getByLabelText('Proteínas (opcional)'), '32,5');
      },
    ],
    [
      'Entrenamiento',
      async () => {
        await fireEvent.press(screen.getByRole('button', { name: 'Fuerza' }));
        await fireEvent.changeText(screen.getByLabelText('Duración'), '45');
      },
    ],
    [
      'Peso',
      async () => {
        await fireEvent.changeText(screen.getByLabelText('Peso'), '72,4');
      },
    ],
    [
      'Actividad',
      async () => {
        await fireEvent.press(screen.getByRole('button', { name: 'Caminata' }));
        await fireEvent.changeText(screen.getByLabelText('Duración'), '30');
        await fireEvent.changeText(screen.getByLabelText('Pasos (opcional)'), '4500');
      },
    ],
  ])('saves a valid %s entry from the Progreso tab', async (action, fill) => {
    await renderRouter(APP_DIR, { initialUrl: '/progress' });
    await openForm(action);
    await fill();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen).toHavePathname('/progress');
    await openMenu();
    expect(screen.getByText('1 registro en esta sesión')).toBeTruthy();
  });

  it('marks the selected water preset and fills the amount', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/log/water' });
    await fireEvent.press(screen.getByRole('button', { name: '500 ml' }));
    expect(screen.getByLabelText('Cantidad').props.value).toBe('500');
    expect(screen.getByRole('button', { name: '500 ml' }).props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
  });

  it('closes an untouched form immediately on cancel', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await openForm('Comida');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(screen).toHavePathname('/');
  });

  it('asks before discarding an edited form and keeps the values on "Seguir editando"', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await openForm('Comida');
    await fireEvent.changeText(screen.getByLabelText('Descripción'), 'Avena');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(Alert.alert).toHaveBeenCalledWith('¿Descartar este registro?', undefined, expect.any(Array));
    await act(async () => {
      lastAlertButtons()
        .find((button) => button.text === 'Seguir editando')
        ?.onPress?.();
    });
    expect(screen).toHavePathname('/log/meal');
    expect(screen.getByLabelText('Descripción').props.value).toBe('Avena');
  });

  it('discards an edited form on "Descartar" without storing anything', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });
    await openForm('Comida');
    await fireEvent.changeText(screen.getByLabelText('Descripción'), 'Avena');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await act(async () => {
      lastAlertButtons()
        .find((button) => button.text === 'Descartar')
        ?.onPress?.();
    });
    expect(screen).toHavePathname('/');
    await openMenu();
    expect(screen.getByText('0 registros en esta sesión')).toBeTruthy();
  });
});

describe('narrow layout (320 pt)', () => {
  type StyleNode = { props?: { style?: unknown }; children?: StyleNode[] | null } | string;

  function collectFixedWidths(node: StyleNode | StyleNode[] | null, widths: number[] = []): number[] {
    if (node === null || typeof node === 'string') {
      return widths;
    }
    if (Array.isArray(node)) {
      node.forEach((child) => collectFixedWidths(child, widths));
      return widths;
    }
    const styles = [node.props?.style].flat(Infinity) as ({ width?: unknown; minWidth?: unknown } | null)[];
    styles.forEach((style) => {
      [style?.width, style?.minWidth].forEach((value) => {
        if (typeof value === 'number') {
          widths.push(value);
        }
      });
    });
    collectFixedWidths(node.children ?? null, widths);
    return widths;
  }

  it.each(['/', '/pet-setup', '/training', '/nutrition', '/progress', '/log/meal', '/log/workout', '/log/water', '/log/weight', '/log/activity'])(
    '%s uses no fixed width wider than a 320 pt window',
    async (path) => {
      await renderRouter(APP_DIR, { initialUrl: path });
      const widths = collectFixedWidths(screen.toJSON() as StyleNode | StyleNode[] | null);
      expect(widths.filter((width) => width > 320)).toEqual([]);
    },
  );
});
