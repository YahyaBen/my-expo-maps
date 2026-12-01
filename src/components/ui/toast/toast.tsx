import { radii, spacing } from '@/constants/layout';
import { uxTheme } from '@/constants/themes/ux';
import { useAppTheme } from '@/hooks/use-theme';
import { horizontalSafeAreaInset } from '@/lib/screen-insets';
import { Column, Row } from '@expo/ui';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonContent } from '../button/button';
import { UniversalHost, useHostColorScheme } from '../host/universal-host';
import { Icon } from '../icon/icon';
import { nativeFillWidth, nativeRowWeight } from '../native/native-fill-width';
import { UniversalTextContent } from '../text/universal-text';

const icons = {
  success: Icon.select({ ios: 'checkmark.circle.fill', android: 'check_circle' }),
  warning: Icon.select({ ios: 'exclamationmark.triangle.fill', android: 'warning' }),
  info: Icon.select({ ios: 'info.circle.fill', android: 'info' }),
  error: Icon.select({ ios: 'xmark.circle.fill', android: 'error' }),
};
const closeIcon = Icon.select({ ios: 'xmark', android: 'close' });

export type ToastVariant = keyof typeof icons;
export type ToastOptions = {
  variant: ToastVariant;
  title: string;
  message?: string;
};
export type ToastProps = ToastOptions & { onDismiss: () => void };

export function Toast({ variant, title, message, onDismiss }: Readonly<ToastProps>) {
  const { t } = useTranslation();
  const { colors, scheme } = useAppTheme(useHostColorScheme());
  const fallback = uxTheme[scheme];
  const container = `${variant}Container` as const;
  const insets = useSafeAreaInsets();
  const gutter = horizontalSafeAreaInset(insets) + spacing.lg;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        bottom: insets.bottom + spacing.lg,
        left: gutter,
        right: gutter,
        alignItems: 'center',
      }}
    >
      <UniversalHost ignoreSafeArea="all" style={{ maxWidth: 440 }}>
        <Row
          alignment="center"
          spacing={spacing.md}
          modifiers={nativeFillWidth}
          style={{
            backgroundColor: colors.surfaceRaised ?? fallback.surfaceRaised,
            borderColor: colors.border ?? fallback.border,
            borderWidth: 1,
            borderRadius: radii.card,
            paddingLeft: spacing.md,
            paddingRight: spacing.xs,
            paddingVertical: spacing.sm,
          }}
          testID={`toast-${variant}`}
        >
          <Row
            style={{
              borderRadius: radii.control,
              backgroundColor: colors[container] ?? fallback[container],
              padding: spacing.sm,
            }}
          >
            <Icon name={icons[variant]} color={colors[variant] ?? fallback[variant]} size={20} />
          </Row>
          <Column spacing={spacing.xs} modifiers={nativeRowWeight}>
            <UniversalTextContent variant="label">{title}</UniversalTextContent>
            {message ? (
              <UniversalTextContent variant="caption" tone="muted">
                {message}
              </UniversalTextContent>
            ) : null}
          </Column>
          <ButtonContent
            accessibilityLabel={t('common.close')}
            circular
            onPress={onDismiss}
            size="sm"
            testID="toast-dismiss"
            variant="tertiary"
          >
            <Icon name={closeIcon} size={16} />
          </ButtonContent>
        </Row>
      </UniversalHost>
    </View>
  );
}
