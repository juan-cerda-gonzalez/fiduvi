import { render, screen } from '@testing-library/react-native';
import { Animated, StyleSheet } from 'react-native';

import { colors } from '@/theme';
import { useReduceMotion } from '@/utils/useReduceMotion';

import { SpeechBubble } from '../SpeechBubble';

jest.mock('@/utils/useReduceMotion', () => ({ useReduceMotion: jest.fn(() => false) }));

const mockedUseReduceMotion = jest.mocked(useReduceMotion);

describe('SpeechBubble', () => {
  let springSpy: jest.SpyInstance;

  beforeEach(() => {
    mockedUseReduceMotion.mockReturnValue(false);
    springSpy = jest.spyOn(Animated, 'spring');
  });

  afterEach(() => {
    springSpy.mockRestore();
  });

  it('shows the message as text, not as a button', async () => {
    await render(<SpeechBubble message="¡Hola! Qué bueno verte" />);
    expect(screen.getByText('¡Hola! Qué bueno verte')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('uses the surface token for its background and the accent token for its border', async () => {
    await render(<SpeechBubble message="Hola" testID="bubble" />);
    const style = StyleSheet.flatten(screen.getByTestId('bubble').props.style);
    expect(style.backgroundColor).toBe(colors.surface);
    expect(style.borderColor).toBe(colors.accent);
  });

  it('does not animate by default', async () => {
    const view = await render(<SpeechBubble message="Uno" />);
    await view.rerender(<SpeechBubble message="Dos" />);
    expect(springSpy).not.toHaveBeenCalled();
  });

  it('pops in again each time the message changes when animateOnChange is set', async () => {
    const view = await render(<SpeechBubble message="Uno" animateOnChange />);
    const callsAfterMount = springSpy.mock.calls.length;
    expect(callsAfterMount).toBeGreaterThan(0);
    await view.rerender(<SpeechBubble message="Dos" animateOnChange />);
    expect(springSpy.mock.calls.length).toBeGreaterThan(callsAfterMount);
    expect(screen.getByText('Dos')).toBeTruthy();
  });

  it('shows the new message without the pop when reduce motion is enabled', async () => {
    mockedUseReduceMotion.mockReturnValue(true);
    const view = await render(<SpeechBubble message="Uno" animateOnChange />);
    await view.rerender(<SpeechBubble message="Dos" animateOnChange />);
    expect(springSpy).not.toHaveBeenCalled();
    expect(screen.getByText('Dos')).toBeTruthy();
  });
});
