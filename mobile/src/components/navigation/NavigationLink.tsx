import { Link } from 'expo-router';
import type { Href } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { colors, radius, sizes, spacing } from '@/theme';

import { AppIcon } from '../ui/AppIcon';
import type { AppIconName } from '../ui/AppIcon';
import { AppText } from '../ui/AppText';

type NavigationLinkProps = {
  href: Href;
  label: string;
  icon?: AppIconName;
};

/** Row link to a secondary screen. */
export function NavigationLink({ href, label, icon }: NavigationLinkProps): React.JSX.Element {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={label} style={styles.link}>
        {icon ? <AppIcon name={icon} color="primary" /> : null}
        <AppText variant="label" color="primary" style={styles.label}>
          {label}
        </AppText>
        <AppIcon name="chevronRight" color="primary" size="sm" />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: sizes.touchTarget,
    minWidth: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: sizes.borderWidth,
    borderColor: colors.divider,
    backgroundColor: colors.surface,
  },
  label: { flex: 1 },
});
