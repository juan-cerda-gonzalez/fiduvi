import { StyleSheet, View } from 'react-native';

import { colors, radius, sizes } from '@/theme';

type ProgressBarProps = {
  /** Fraction completed; values outside 0..1 are clamped. */
  progress: number;
  accessibilityLabel: string;
};

export function clampProgress(progress: number): number {
  if (Number.isNaN(progress)) {
    return 0;
  }
  return Math.min(1, Math.max(0, progress));
}

export function ProgressBar({ progress, accessibilityLabel }: ProgressBarProps): React.JSX.Element {
  const percent = Math.round(clampProgress(progress) * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={styles.track}
    >
      <View testID="progress-bar-fill" style={[styles.fill, { width: `${percent}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: sizes.progressBarHeight,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.secondary },
});
