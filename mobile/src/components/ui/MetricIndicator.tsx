import { StyleSheet, View } from 'react-native';

import { strings } from '@/i18n/es';
import { spacing } from '@/theme';

import { AppIcon } from './AppIcon';
import type { AppIconName } from './AppIcon';
import { AppText } from './AppText';
import { ProgressBar } from './ProgressBar';

type MetricIndicatorProps = {
  label: string;
  value: number;
  unit: string;
  target?: number;
  icon?: AppIconName;
};

/** Label, value with unit and, when a target is set, a progress bar. Read as one sentence. */
export function MetricIndicator({ label, value, unit, target, icon }: MetricIndicatorProps): React.JSX.Element {
  const hasTarget = target !== undefined && target > 0;
  const formattedValue = `${value} ${unit}`;
  const accessibilityLabel = hasTarget
    ? strings.metric.withTarget(label, formattedValue, `${target} ${unit}`)
    : strings.metric.withoutTarget(label, formattedValue);
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.container}>
      <View style={styles.header}>
        {icon ? <AppIcon name={icon} size="sm" color="textSecondary" /> : null}
        <AppText variant="label" color="textSecondary">
          {label}
        </AppText>
      </View>
      <AppText variant="subtitle">{formattedValue}</AppText>
      {hasTarget ? <ProgressBar progress={value / target} accessibilityLabel={label} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
