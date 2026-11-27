import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppIcon } from '../AppIcon';
import { EmptyState } from '../EmptyState';
import { ErrorState } from '../ErrorState';
import { LoadingState } from '../LoadingState';

describe('AppIcon', () => {
  it('is hidden from accessibility when decorative', async () => {
    await render(<AppIcon name="water" testID="icon" />);
    const icon = screen.getByTestId('icon', { includeHiddenElements: true });
    expect(icon.props.accessible).toBe(false);
    expect(icon.props.importantForAccessibility).toBe('no-hide-descendants');
  });

  it('is exposed as an image when it has an accessibility label', async () => {
    await render(<AppIcon name="water" accessibilityLabel="Agua" />);
    expect(screen.getByRole('image', { name: 'Agua' })).toBeTruthy();
  });
});

describe('EmptyState', () => {
  it('renders title and description and calls the action', async () => {
    const onAction = jest.fn();
    await render(
      <EmptyState
        icon="nutrition"
        title="Sin comidas"
        description="Registra tu primera comida"
        actionLabel="Registrar comida"
        onAction={onAction}
      />,
    );
    expect(screen.getByText('Sin comidas')).toBeTruthy();
    expect(screen.getByText('Registra tu primera comida')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar comida' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders no button without an action', async () => {
    await render(<EmptyState icon="empty" title="Sin datos" description="Nada aún" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('LoadingState', () => {
  it('is announced as busy with its label', async () => {
    await render(<LoadingState label="Cargando" />);
    const loading = screen.getByLabelText('Cargando');
    expect(loading.props.accessibilityState).toEqual(expect.objectContaining({ busy: true }));
  });
});

describe('ErrorState', () => {
  it('shows the user-facing message and retries once', async () => {
    const onRetry = jest.fn();
    await render(
      <ErrorState title="Algo salió mal" message="Inténtalo de nuevo" retryLabel="Reintentar" onRetry={onRetry} />,
    );
    expect(screen.getByText('Algo salió mal')).toBeTruthy();
    expect(screen.getByText('Inténtalo de nuevo')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
