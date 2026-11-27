import { StyleSheet, View } from 'react-native';

import { AppText, Button, Screen } from '@/components/ui';
import { strings } from '@/i18n/es';
import { spacing } from '@/theme';

type QuickLogFormLayoutProps = {
  title: string;
  isSubmitting: boolean;
  onSave: () => void;
  onCancel: () => void;
  children: React.ReactNode;
};

/** Shared frame of the quick log forms: title, session notice, fields, Guardar and Cancelar. */
export function QuickLogFormLayout({
  title,
  isSubmitting,
  onSave,
  onCancel,
  children,
}: QuickLogFormLayoutProps): React.JSX.Element {
  return (
    <Screen keyboardAvoiding>
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        {strings.forms.sessionNotice}
      </AppText>
      <View style={styles.fields}>{children}</View>
      <View style={styles.actions}>
        <Button label={strings.common.save} onPress={onSave} loading={isSubmitting} />
        <Button label={strings.common.cancel} variant="ghost" onPress={onCancel} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.lg },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
