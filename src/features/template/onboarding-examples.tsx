import { OnboardingFlow } from '@/features/onboarding/onboarding-flow';
import { BottomSheet, ButtonContent } from '@components/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export function OnboardingExamples() {
  const { t } = useTranslation();
  const [{ open, session }, setPresentation] = useState({ open: false, session: 0 });

  function dismiss() {
    setPresentation((current) =>
      current.session === session && current.open ? { ...current, open: false } : current,
    );
  }

  return (
    <>
      <ButtonContent
        variant="primary"
        label={t('componentCatalog.names.page')}
        onPress={() => router.navigate({ pathname: '/onboarding', params: { replay: '1' } })}
        testID="component-onboarding-page-trigger"
        fullWidth
      />
      <ButtonContent
        variant="secondary"
        label={t('componentCatalog.names.bottom-sheet')}
        onPress={() =>
          setPresentation((current) =>
            current.open ? current : { open: true, session: current.session + 1 },
          )
        }
        testID="component-onboarding-sheet-trigger"
        fullWidth
      />
      <BottomSheet
        isPresented={open}
        onDismiss={dismiss}
        heightFraction={0.82}
        testID="component-onboarding-sheet"
      >
        {session > 0 ? (
          <OnboardingFlow key={session} sheet preview active={open} onFinish={dismiss} />
        ) : null}
      </BottomSheet>
    </>
  );
}
