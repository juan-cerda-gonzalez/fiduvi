import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { colors, elevation, radius, sizes, spacing } from '@/theme';
import { useReduceMotion } from '@/utils/useReduceMotion';

import { AppText } from './AppText';

type SpeechBubbleProps = {
  message: string;
  /** Pops the bubble in (scale and fade) on mount and on every new message, unless reduce motion is on. */
  animateOnChange?: boolean;
  testID?: string;
};

const POP_START_SCALE = 0.8;

/** Speech bubble for messages from the pet. Read by screen readers as plain text. */
export function SpeechBubble({ message, animateOnChange = false, testID }: SpeechBubbleProps): React.JSX.Element {
  const reduceMotion = useReduceMotion();
  const shouldAnimate = animateOnChange && !reduceMotion;
  const [pop] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!shouldAnimate) {
      pop.setValue(1);
      return undefined;
    }
    pop.setValue(0);
    const animation = Animated.spring(pop, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [message, shouldAnimate, pop]);

  const animatedStyle = {
    opacity: pop.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
    transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [POP_START_SCALE, 1] }) }],
  };

  return (
    <Animated.View style={[styles.wrapper, animatedStyle]}>
      <View testID={testID} style={styles.bubble}>
        <AppText variant="subtitle" align="center">
          {message}
        </AppText>
      </View>
      <View style={styles.tail} importantForAccessibility="no" accessibilityElementsHidden />
    </Animated.View>
  );
}

const TAIL_SIZE = spacing.md;

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center' },
  bubble: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: sizes.borderWidth * 2,
    borderColor: colors.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...elevation.low,
  },
  tail: {
    width: TAIL_SIZE,
    height: TAIL_SIZE,
    marginTop: -TAIL_SIZE / 2 - sizes.borderWidth,
    backgroundColor: colors.surface,
    borderRightWidth: sizes.borderWidth * 2,
    borderBottomWidth: sizes.borderWidth * 2,
    borderColor: colors.accent,
    transform: [{ rotate: '45deg' }],
  },
});
