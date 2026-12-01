import { getBrandHeadingFont } from '@/config/brand-assets';
import { useLanguage } from '@/context/language.context';
import { useLayoutDirection } from '@/context/layout-direction.context';
import { useMotionEnabled } from '@/hooks/use-motion-enabled';
import { useThemeColors } from '@/hooks/use-theme';
import { horizontalSafeAreaInset } from '@/lib/screen-insets';
import {
  ButtonContent,
  Column,
  Icon,
  nativeFillSize,
  nativeFillWidth,
  nativeRowWeight,
  Row,
  ScrollView,
  Spacer,
  StepTransition,
  UniversalTextContent as Text,
} from '@components/ui';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, BackHandler, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const steps = [
  {
    id: 'discover',
    icon: Icon.select({ ios: 'safari.fill', android: 'explore' }),
    surface: '#24254F',
    accent: '#8F9DF5',
  },
  {
    id: 'appearance',
    icon: Icon.select({ ios: 'paintpalette.fill', android: 'palette' }),
    surface: '#173A36',
    accent: '#77D7BD',
  },
  {
    id: 'components',
    icon: Icon.select({ ios: 'square.grid.2x2.fill', android: 'widgets' }),
    surface: '#472C40',
    accent: '#F1A9CC',
  },
] as const;

export function OnboardingFlow({
  preview = false,
  sheet = false,
  active = true,
  saving = false,
  onFinish,
}: Readonly<{
  preview?: boolean;
  sheet?: boolean;
  active?: boolean;
  saving?: boolean;
  onFinish: () => void;
}>) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { height } = useWindowDimensions();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const direction = useLayoutDirection();
  const focused = useIsFocused();
  const animate = useMotionEnabled(focused && active);
  const [{ index, moved }, setStep] = useState({ index: 0, moved: false });
  const selectedStep = useRef(0);
  const { id, icon, surface, accent } = steps[index];
  const lastStep = index === steps.length - 1;
  const stepLabel = t('onboarding.step', { current: index + 1, total: steps.length });
  const artworkHeight = sheet ? 144 : Math.min(272, Math.max(144, height * 0.34));

  const moveToStep = useCallback(
    (next: number) => {
      const step = steps[next];
      if (!step || next === selectedStep.current || saving || !active) return;
      selectedStep.current = next;
      setStep({ index: next, moved: true });
      AccessibilityInfo.announceForAccessibility(
        [
          t('onboarding.step', { current: next + 1, total: steps.length }),
          t(`onboarding.${step.id}.title`),
        ].join('. '),
      );
    },
    [active, saving, t],
  );

  useFocusEffect(
    useCallback(() => {
      if (sheet) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (saving) return true;
        if (selectedStep.current === 0) return false;
        moveToStep(selectedStep.current - 1);
        return true;
      });
      return () => subscription.remove();
    }, [moveToStep, saving, sheet]),
  );

  return (
    <Column
      modifiers={nativeFillSize}
      style={
        sheet
          ? { paddingTop: 4, paddingBottom: 12 }
          : {
              paddingHorizontal: Math.max(24, horizontalSafeAreaInset(insets) + 12),
              paddingTop: 8,
              paddingBottom: insets.bottom + 12,
            }
      }
      testID={sheet ? 'onboarding-sheet-content' : 'onboarding-screen'}
    >
      <Column spacing={8} modifiers={nativeFillWidth}>
        <Row alignment="center" spacing={12} modifiers={nativeFillWidth}>
          <Column modifiers={nativeRowWeight}>
            <Text variant="label" tone="primary" testID="onboarding-progress">
              {stepLabel}
            </Text>
          </Column>
          <ButtonContent
            variant="tertiary"
            size="sm"
            label={t(preview ? 'common.close' : 'onboarding.skip')}
            onPress={onFinish}
            disabled={saving}
            testID="onboarding-skip"
          />
        </Row>
        <Row spacing={6} modifiers={nativeFillWidth}>
          {steps.map(({ id }, position) => (
            <Column key={id} modifiers={nativeRowWeight}>
              <Column
                style={{
                  width: '100%',
                  height: 4,
                  borderRadius: 2,
                  backgroundColor:
                    position <= index
                      ? (colors.tint ?? '#6875E8')
                      : (colors.surfaceVariant ?? '#80808038'),
                }}
              />
            </Column>
          ))}
        </Row>
      </Column>
      <StepTransition key={id} animate={animate && moved}>
        <ScrollView modifiers={nativeFillSize} testID="onboarding-scroll">
          <Column
            spacing={sheet ? 16 : 24}
            modifiers={nativeFillWidth}
            style={{ paddingVertical: 20 }}
          >
            <Column
              spacing={0}
              alignment="center"
              style={{
                width: '100%',
                height: artworkHeight,
                borderRadius: 28,
                backgroundColor: surface,
              }}
              testID={`onboarding-${id}-banner`}
            >
              <Spacer flexible />
              <Column
                spacing={0}
                alignment="center"
                style={{
                  width: 116,
                  height: 116,
                  borderRadius: 58,
                  borderWidth: 1,
                  borderColor: `${accent}80`,
                  backgroundColor: surface,
                }}
              >
                <Spacer flexible />
                <Column
                  spacing={0}
                  alignment="center"
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: 30,
                    backgroundColor: `${accent}24`,
                  }}
                >
                  <Spacer flexible />
                  <Icon name={icon} size={44} color={accent} />
                  <Spacer flexible />
                </Column>
                <Spacer flexible />
              </Column>
              <Spacer flexible />
            </Column>
            <Column spacing={10} modifiers={nativeFillWidth}>
              <Text
                variant={sheet ? 'title' : 'heading'}
                textStyle={{ fontFamily: getBrandHeadingFont(language) }}
                testID={`onboarding-${id}-title`}
              >
                {t(`onboarding.${id}.title`)}
              </Text>
              <Text variant="body" tone="muted">
                {t(`onboarding.${id}.description`)}
              </Text>
            </Column>
          </Column>
        </ScrollView>
      </StepTransition>
      <Row alignment="center" spacing={12} modifiers={nativeFillWidth}>
        {index > 0 ? (
          <ButtonContent
            variant="secondary"
            size="lg"
            circular
            accessibilityLabel={t('common.goBack')}
            onPress={() => moveToStep(index - 1)}
            disabled={saving}
            testID="onboarding-back"
          >
            <Icon
              name={Icon.select({
                ios: 'arrow.backward',
                android: direction === 'rtl' ? 'arrow_forward' : 'arrow_back',
              })}
              size={20}
            />
          </ButtonContent>
        ) : null}
        <Column modifiers={nativeRowWeight}>
          <ButtonContent
            variant="primary"
            size="lg"
            fullWidth
            label={t(saving ? 'common.wait' : lastStep ? 'onboarding.start' : 'onboarding.next')}
            onPress={lastStep ? onFinish : () => moveToStep(index + 1)}
            disabled={saving}
            testID="onboarding-next"
          />
        </Column>
      </Row>
    </Column>
  );
}
