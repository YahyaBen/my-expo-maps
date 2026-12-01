import { useAppearanceSettings, type AppearanceTransitionStyle } from '@/context/theme.context';
import { useMotionEnabled } from '@/hooks/use-motion-enabled';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Canvas, Group, Image, usePathValue, type SkImage } from 'react-native-skia';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { StyleSheet, View, type ViewInstance, type ViewProps } from 'react-native';
import {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import type { PickerLayout } from '../picker/picker';
import { captureAppearance } from './capture-appearance';
import { XboxSnapshotReveal } from './xbox-snapshot-reveal';

export type SnapshotRevealFrame = {
  x: number;
  y: number;
  width: number;
  height: number;
  shrinking: boolean;
};
type Transition = {
  owner: ReturnType<typeof useAppearanceSettings>['setColorScheme'];
  origin: RefObject<ViewInstance | null>;
  busy: boolean;
  run: (apply: () => void, origin: PickerLayout | null, shrinking: boolean) => void;
};
const TransitionContext = createContext<Transition | null>(null);

type ActiveReveal = SnapshotRevealFrame & {
  style: AppearanceTransitionStyle;
  sourceScheme: 'light' | 'dark';
  onCovered: () => void;
  onComplete: () => void;
};

type Capture = {
  apply: (() => void) | null;
  snapshot: SkImage | null;
  timeout: ReturnType<typeof setTimeout>;
};

/** Only coordinates presentation. The existing provider still owns saved preferences. */
export function AppearanceTransition({
  enabled,
  children,
  ...props
}: Readonly<ViewProps & { enabled: boolean }>) {
  const { setColorScheme, transitionStyle } = useAppearanceSettings();
  const sourceScheme = useColorScheme();
  const animate = useMotionEnabled(enabled);
  const capture = useRef<ViewInstance>(null);
  const navigationOrigin = useRef<ViewInstance>(null);
  const size = useRef<Pick<PickerLayout, 'width' | 'height'> | null>(null);
  const active = useRef<Capture | null>(null);
  const image = useSharedValue<SkImage | null>(null);
  const [reveal, setReveal] = useState<ActiveReveal | 'capturing' | null>(null);
  const busy = reveal !== null;

  const release = useCallback(() => {
    const operation = active.current;
    if (!operation) return;
    active.current = null;
    clearTimeout(operation.timeout);
    const previous = operation.snapshot;
    // Wait for the UI runtime to stop drawing the full-screen texture before releasing it.
    if (previous) {
      image.set(null);
      const dispose = () => previous.dispose();
      scheduleOnUI(() => {
        'worklet';
        scheduleOnRN(dispose);
      });
    }
    return operation;
  }, [image]);

  const finish = useCallback(() => {
    const operation = release();
    if (!operation) return;
    operation.apply?.();
    setReveal(null);
  }, [release]);

  useLayoutEffect(
    () => () => {
      release();
    },
    [release],
  );

  useEffect(() => {
    if (animate) return finish;
  }, [animate, finish]);

  const run = useCallback<Transition['run']>(
    (apply, origin, shrinking) => {
      if (active.current) return;
      const bounds = size.current;
      const circular = transitionStyle === 'circular';
      if (
        !animate ||
        (circular && !origin && !navigationOrigin.current) ||
        !bounds ||
        bounds.width <= 0 ||
        bounds.height <= 0
      ) {
        apply();
        return;
      }
      const operation: Capture = {
        apply,
        snapshot: null,
        // A missing native capture callback must not leave the screen locked.
        timeout: setTimeout(finish, 1_000),
      };
      active.current = operation;
      setReveal('capturing');
      // Capture only on selection, after the native picker has received its dismissal.
      requestAnimationFrame(async () => {
        if (active.current !== operation) return;
        try {
          const [captured, windowFrames] = await Promise.all([
            captureAppearance(capture),
            circular
              ? Promise.all([
                  measureAppearanceOrigin(capture.current),
                  measureAppearanceOrigin(navigationOrigin.current),
                ])
              : null,
          ]);
          if (active.current !== operation) {
            captured?.dispose();
            return;
          }
          const [root, dock] = windowFrames ?? [];
          const target = dock ?? origin;
          if (!captured || (circular && !target)) {
            captured?.dispose();
            finish();
            return;
          }
          operation.snapshot = captured;
          clearTimeout(operation.timeout);
          image.set(captured);
          setReveal({
            x:
              root && target
                ? Math.max(0, Math.min(bounds.width, target.x + target.width / 2 - root.x))
                : bounds.width / 2,
            y:
              root && target
                ? Math.max(0, Math.min(bounds.height, target.y + target.height / 2 - root.y))
                : bounds.height,
            width: bounds.width,
            height: bounds.height,
            shrinking,
            style: transitionStyle,
            sourceScheme,
            onCovered: () => {
              if (active.current !== operation) return;
              const apply = operation.apply;
              operation.apply = null;
              apply?.();
            },
            onComplete: () => {
              if (active.current === operation) finish();
            },
          });
        } catch (error) {
          // A failed snapshot must never prevent changing or saving appearance.
          if (active.current === operation) {
            if (__DEV__) console.warn('[AppearanceTransition] Theme reveal failed.', error);
            finish();
          }
        }
      });
    },
    [animate, finish, image, sourceScheme, transitionStyle],
  );
  const transition = useMemo(
    () => ({ owner: setColorScheme, origin: navigationOrigin, busy, run }),
    [setColorScheme, busy, run],
  );

  return (
    <TransitionContext.Provider value={transition}>
      <View style={styles.fill}>
        <View
          {...props}
          ref={capture}
          collapsable={false}
          pointerEvents={busy ? 'none' : props.pointerEvents}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            if (size.current?.width !== width || size.current.height !== height) {
              size.current = { width, height };
              finish();
            }
            props.onLayout?.(event);
          }}
        >
          {children}
        </View>
        {reveal && reveal !== 'capturing' ? (
          reveal.style === 'circular' ? (
            <SnapshotReveal
              reveal={reveal}
              duration={450}
              image={image}
              onCovered={reveal.onCovered}
              onComplete={reveal.onComplete}
            />
          ) : (
            <XboxSnapshotReveal
              width={reveal.width}
              height={reveal.height}
              logo={reveal.style}
              sourceScheme={reveal.sourceScheme}
              image={image}
              onCovered={reveal.onCovered}
              onComplete={reveal.onComplete}
            />
          )
        ) : null}
      </View>
    </TransitionContext.Provider>
  );
}

export function useAppearanceTransition() {
  const transition = useContext(TransitionContext);
  const { setColorScheme } = useAppearanceSettings();
  // A nested preview must never capture or change the app root's presentation.
  return transition?.owner === setColorScheme ? transition : null;
}

/** The app shell supplies the native frame centered on its floating navigation action. */
export function useAppearanceTransitionOrigin() {
  return useAppearanceTransition()?.origin;
}

function measureAppearanceOrigin(view: ViewInstance | null): Promise<PickerLayout | null> {
  if (!view) return Promise.resolve(null);
  return new Promise((resolve) => {
    // A detached native view may not call back. Keep the reveal moving with its fallback origin.
    const timeout = setTimeout(() => resolve(null), 100);
    try {
      view.measureInWindow((x, y, width, height) => {
        clearTimeout(timeout);
        resolve(width > 0 && height > 0 ? { x, y, width, height } : null);
      });
    } catch {
      clearTimeout(timeout);
      resolve(null);
    }
  });
}

/** Shared circular reveal; callers own snapshot capture, changes and image disposal. */
export function SnapshotReveal({
  reveal: { x, y, width, height, shrinking },
  duration = 1200,
  image,
  onCovered,
  onComplete,
  testID = 'app-appearance-reveal',
}: Readonly<{
  reveal: SnapshotRevealFrame;
  duration?: number;
  image: SharedValue<SkImage | null>;
  onCovered: () => void;
  onComplete: () => void;
  testID?: string;
}>) {
  const maxRadius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 1;
  const radius = useSharedValue(shrinking ? maxRadius : 0);
  const clip = usePathValue((builder) => {
    'worklet';
    builder.addCircle(x, y, radius.get());
  });

  useEffect(() => {
    // Cover the old content before applying the change, then give native content a commit.
    let frameId = requestAnimationFrame(() => {
      onCovered();
      frameId = requestAnimationFrame(() => {
        frameId = requestAnimationFrame(() => {
          radius.set(
            withTiming(
              shrinking ? 0 : maxRadius,
              {
                duration,
                easing: Easing.bezier(0.215, 0.61, 0.355, 1),
                reduceMotion: ReduceMotion.Never,
              },
              (finished) => {
                if (finished) scheduleOnRN(onComplete);
              },
            ),
          );
        });
      });
    });
    return () => {
      cancelAnimationFrame(frameId);
      cancelAnimation(radius);
    };
  }, [duration, maxRadius, onComplete, onCovered, radius, shrinking]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      <Canvas style={styles.fill} pointerEvents="none">
        <Group clip={clip} invertClip={!shrinking}>
          <Image image={image} x={0} y={0} width={width} height={height} fit="fill" />
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
