import {
  BottomSheet,
  ButtonContent,
  Column,
  nativeFillWidth,
  UniversalTextContent as Text,
} from '@components/ui';
import { PermissionStatus } from 'expo';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking, Platform } from 'react-native';
import { getAppBrand } from '@/config/brand';
import { spacing } from '@/constants/layout';
import { showAlert } from '@/lib/alerts';

export function NotificationPermissionPrompt() {
  const { t } = useTranslation();
  const [presented, setPresented] = useState(false);

  useEffect(() => {
    let disposed = false;
    let needsCheck = true;
    let checking = false;
    let requesting = false;

    async function checkPermission() {
      const { getNotificationPermission, requestNotificationPermission } =
        await import('@/lib/device-permissions');
      if (disposed || needsCheck) return;
      const current = await getNotificationPermission();
      if (disposed || needsCheck) return;
      if (AppState.currentState !== 'active') {
        needsCheck = true;
        return;
      }

      const askFirstTime =
        !current.granted && current.canAskAgain && current.status === PermissionStatus.UNDETERMINED;
      setPresented(!current.granted && !askFirstTime);
      let granted = current.granted;
      if (askFirstTime) {
        requesting = true;
        try {
          granted = (await requestNotificationPermission()).granted;
        } finally {
          requesting = false;
        }
      }

      const brand = getAppBrand();
      if (disposed || !granted || Platform.OS !== 'android' || !brand.pushNotifications) return;
      if (!brand.pushTopic) return;
      void import('@/lib/push-notifications')
        .then(({ subscribeToPushTopic }) => {
          if (!disposed) return subscribeToPushTopic();
        })
        .catch(() => console.warn('[Notifications] Could not join the configured push topic.'));
    }

    function onAppState(state: typeof AppState.currentState) {
      // The OS permission dialog can change AppState during the same app open.
      if (state === 'background' && !requesting) needsCheck = true;
      if (state !== 'active' || !needsCheck || checking) return;
      needsCheck = false;
      checking = true;
      void checkPermission()
        .catch(() => console.warn('[Notifications] Could not check notification permission.'))
        .finally(() => {
          checking = false;
          if (!disposed && needsCheck) onAppState(AppState.currentState);
        });
    }

    const subscription = AppState.addEventListener('change', onAppState);
    onAppState(AppState.currentState);
    return () => {
      disposed = true;
      subscription.remove();
    };
  }, []);

  function openSettings() {
    setPresented(false);
    void Linking.openSettings().catch(() => {
      showAlert({ variant: 'error', message: t('settings.permissions.settingsFailed') });
    });
  }

  return (
    <BottomSheet
      isPresented={presented}
      onDismiss={() => setPresented(false)}
      testID="notification-permission-prompt"
    >
      <Column spacing={spacing.md} modifiers={nativeFillWidth}>
        <Text variant="title">{t('settings.permissions.notifications')}</Text>
        <Text>{t('settings.permissions.notificationsReminder')}</Text>
        <ButtonContent
          variant="primary"
          label={t('settings.permissions.systemSettings')}
          fullWidth
          onPress={openSettings}
          testID="notification-permission-settings"
        />
        <ButtonContent
          variant="secondary"
          label={t('common.cancel')}
          fullWidth
          onPress={() => setPresented(false)}
          testID="notification-permission-dismiss"
        />
      </Column>
    </BottomSheet>
  );
}
