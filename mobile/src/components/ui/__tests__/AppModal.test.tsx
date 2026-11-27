import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { TestSafeAreaProvider } from '@/test/utils/TestSafeAreaProvider';

import { AppModal } from '../AppModal';

async function renderModal() {
  const onClose = jest.fn();
  await render(
    <TestSafeAreaProvider>
      <AppModal visible title="Registrar" closeAccessibilityLabel="Cerrar" onClose={onClose}>
        <Text>Contenido</Text>
      </AppModal>
    </TestSafeAreaProvider>,
  );
  return { onClose };
}

describe('AppModal', () => {
  it('renders its title and content when visible', async () => {
    await renderModal();
    expect(screen.getByText('Registrar')).toBeTruthy();
    expect(screen.getByText('Contenido')).toBeTruthy();
  });

  it('calls onClose once from the close control', async () => {
    const { onClose } = await renderModal();
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose once from the backdrop', async () => {
    const { onClose } = await renderModal();
    await fireEvent.press(screen.getByTestId('app-modal-backdrop', { includeHiddenElements: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose once from the Android back button', async () => {
    const { onClose } = await renderModal();
    await fireEvent(screen.getByTestId('app-modal'), 'requestClose');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
