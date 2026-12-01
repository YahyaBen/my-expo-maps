import { PageFrame, UniversalHost } from '@components/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { OnboardingFlow } from './onboarding-flow';
import { completeOnboarding } from './onboarding-preference';

export default function OnboardingScreen() {
  const { replay } = useLocalSearchParams<{ replay?: string }>();
  const preview = replay === '1';
  const [saving, setSaving] = useState(false);
  const finishing = useRef(false);

  async function finish() {
    if (finishing.current) return;
    finishing.current = true;
    if (preview) {
      if (router.canGoBack()) router.back();
      else router.replace('/');
      return;
    }
    setSaving(true);
    await completeOnboarding();
    router.dismissTo('/');
  }

  return (
    <PageFrame>
      <UniversalHost
        ignoreSafeArea="all"
        matchContents={false}
        useViewportSizeMeasurement={Platform.OS === 'android'}
        style={{ flex: 1, maxWidth: 520, alignSelf: 'center' }}
      >
        <OnboardingFlow preview={preview} saving={saving} onFinish={() => void finish()} />
      </UniversalHost>
    </PageFrame>
  );
}
