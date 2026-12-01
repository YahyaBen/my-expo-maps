import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColors } from '@/hooks/use-theme';
import { Column, RNHostView } from '@expo/ui';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { version as expoVersion } from 'expo/package.json';
import LottieView from 'lottie-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { getAppBrand } from '@/config/brand';
import { navigationTheme } from '@/constants/navigation-theme';
import { getBrandLaunchArtwork } from '@/config/brand-assets';
import { useAppActive, useAppReducedMotion, useMotionEnabled } from '@/hooks/use-motion-enabled';
import { UniversalHost } from '../host/universal-host';
import { LoadingScreen } from '../loading/loading-state';
import { UniversalText } from '../text/universal-text';
import { LaunchWave, LAUNCH_WAVE_HEIGHT as WAVE_HEIGHT } from './launch-wave';

type LaunchScreenProps = {
  mode?: 'minimal' | 'branded';
  exiting: boolean;
  onReady?: () => void;
  onExitComplete: () => void;
};

export function LaunchScreen({ mode = 'branded', ...props }: Readonly<LaunchScreenProps>) {
  return mode === 'minimal' ? (
    <MinimalLaunchScreen {...props} />
  ) : (
    <BrandedLaunchScreen {...props} />
  );
}

function MinimalLaunchScreen({ exiting, onReady, onExitComplete }: Readonly<LaunchScreenProps>) {
  const active = useAppActive();
  const [laidOut, setLaidOut] = useState(false);
  useEffect(() => {
    if (exiting && laidOut && active) onExitComplete();
  }, [exiting, laidOut, active, onExitComplete]);
  return (
    <View
      testID="app-launch-minimal"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      onLayout={() => {
        setLaidOut(true);
        onReady?.();
      }}
    >
      <LoadingScreen />
    </View>
  );
}

function BrandedLaunchScreen({ exiting, onReady, onExitComplete }: Readonly<LaunchScreenProps>) {
  const { t } = useTranslation();
  const brand = getAppBrand();
  const version = Constants.expoConfig?.version;
  const scheme = useColorScheme();
  const { type: artworkType, source: artworkSource, loop } = getBrandLaunchArtwork(brand, scheme);
  const colors = useThemeColors(scheme);
  const reducedMotion = useAppReducedMotion();
  const active = useAppActive();
  const animate = useMotionEnabled();
  const artwork = useRef<LottieView>(null);
  const finishedArtwork = useRef<number>(undefined);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const artworkSize = Math.max(
    0,
    Math.min(
      260,
      width - insets.left - insets.right - 48,
      height - insets.top - insets.bottom - 100,
    ),
  );
  const offsetY = useSharedValue(0);
  const remainingHold = useRef(2_000);
  const [laidOut, setLaidOut] = useState(false);
  const [artworkLaidOut, setArtworkLaidOut] = useState(false);
  const [settledArtwork, setSettledArtwork] = useState<number>();
  const [holdComplete, setHoldComplete] = useState(false);
  const layoutReady = laidOut && (artworkLaidOut || artworkSize === 0);
  const ready =
    layoutReady &&
    (artworkType !== 'lottie' || artworkSize === 0 || settledArtwork === artworkSource);
  const markArtworkReady = () => setSettledArtwork(artworkSource);
  const completed = useRef(false);
  const finish = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    onExitComplete();
  }, [onExitComplete]);

  useEffect(() => {
    if (!layoutReady || ready) return;
    // Keep launch moving if the native player never emits a load or failure event.
    const timeout = setTimeout(() => setSettledArtwork(artworkSource), 750);
    return () => clearTimeout(timeout);
  }, [layoutReady, ready, artworkSource]);

  useEffect(() => {
    if (ready) onReady?.();
  }, [onReady, ready]);

  useEffect(() => {
    if (ready && animate && finishedArtwork.current !== artworkSource) artwork.current?.play();
    else artwork.current?.pause();
  }, [ready, animate, artworkSource]);

  useEffect(() => {
    if (!ready || !active || holdComplete) return;

    // Overlap the visible branded hold with page preparation; count foreground time only.
    const startedAt = performance.now();
    const hold = setTimeout(() => {
      remainingHold.current = 0;
      setHoldComplete(true);
    }, remainingHold.current);
    return () => {
      clearTimeout(hold);
      remainingHold.current = Math.max(0, remainingHold.current - (performance.now() - startedAt));
    };
  }, [ready, active, holdComplete]);

  useEffect(() => {
    if (!exiting || !active || !holdComplete) return;
    if (reducedMotion) {
      finish();
      return;
    }
    const distance = height + WAVE_HEIGHT;
    const remaining = Math.max(0, Math.min(1, 1 + offsetY.get() / distance));
    offsetY.set(
      withTiming(
        -distance,
        {
          duration: 2_000 * remaining,
          easing: Easing.bezier(0.77, 0, 0.175, 1),
          reduceMotion: ReduceMotion.Never,
        },
        (finished) => {
          if (finished) scheduleOnRN(finish);
        },
      ),
    );
    return () => cancelAnimation(offsetY);
  }, [exiting, active, holdComplete, height, offsetY, finish, reducedMotion]);

  const exitStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offsetY.get() }],
  }));

  return (
    <Animated.View
      testID="app-brand-screen"
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width > 0 && layout.height > 0) setLaidOut(true);
      }}
      accessible
      accessibilityLabel={t('launch.loading', { brandName: brand.name })}
      pointerEvents="auto"
      style={[
        {
          position: 'absolute',
          top: 0,
          right: 0,
          left: 0,
          height: height + WAVE_HEIGHT,
        },
        exitStyle,
      ]}
    >
      <View
        style={{
          height,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor:
            colors.launchWaveBody ?? navigationTheme(scheme, colors).colors.background,
        }}
      >
        <UniversalHost
          colorScheme={scheme}
          matchContents={false}
          ignoreSafeArea="all"
          style={{ width: artworkSize, height: artworkSize }}
        >
          <Column style={{ width: artworkSize, height: artworkSize }}>
            <RNHostView>
              <View
                collapsable={false}
                style={{ flex: 1 }}
                onLayout={({ nativeEvent: { layout } }) => {
                  if (layout.width > 0 && layout.height > 0) setArtworkLaidOut(true);
                }}
              >
                {artworkType === 'lottie' ? (
                  <LottieView
                    key={artworkSource}
                    ref={artwork}
                    source={artworkSource}
                    loop={loop}
                    onAnimationLoaded={markArtworkReady}
                    onAnimationFailure={markArtworkReady}
                    onAnimationFinish={(cancelled) => {
                      if (!cancelled) finishedArtwork.current = artworkSource;
                    }}
                    style={{ flex: 1 }}
                    testID="app-brand-artwork"
                  />
                ) : (
                  <Image
                    source={artworkSource}
                    contentFit="contain"
                    style={{ flex: 1 }}
                    testID="app-brand-artwork"
                    accessible={false}
                  />
                )}
              </View>
            </RNHostView>
          </Column>
        </UniversalHost>
        {version ? (
          <View
            style={{
              position: 'absolute',
              left: insets.left + 16,
              right: insets.right + 16,
              bottom: insets.bottom + 16,
            }}
          >
            <UniversalText
              colorScheme={scheme}
              variant="caption"
              tone="muted"
              textStyle={{ textAlign: 'center' }}
              testID="app-brand-version"
            >
              {`${t('common.appVersion', { version })}\nExpo ${expoVersion}`}
            </UniversalText>
          </View>
        ) : null}
      </View>
      {colors.launchWaveBody === undefined ? null : <LaunchWave colorScheme={scheme} />}
    </Animated.View>
  );
}
