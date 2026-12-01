import { AnimatedVisibility, Box, EnterTransition } from '@expo/ui/jetpack-compose';
import {
  fillMaxSize,
  fillMaxWidth,
  onSizeChanged,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import { useState, type ReactNode } from 'react';

const entrance = EnterTransition.fadeIn({ initialAlpha: 0.35 }).plus(
  EnterTransition.slideInVertically({ initialOffsetY: 0.04 }),
);

export function StepTransition({
  animate,
  children,
}: Readonly<{ animate: boolean; children: ReactNode }>) {
  const [laidOut, setLaidOut] = useState(false);

  return (
    <Box
      modifiers={[
        fillMaxWidth(),
        weight(1),
        onSizeChanged(({ width, height }) => {
          if (width > 0 && height > 0) setLaidOut(true);
        }),
      ]}
    >
      <AnimatedVisibility
        visible={laidOut || !animate}
        enterTransition={entrance}
        modifiers={[fillMaxSize()]}
      >
        {children}
      </AnimatedVisibility>
    </Box>
  );
}
