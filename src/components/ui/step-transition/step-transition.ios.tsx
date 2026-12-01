import { VStack } from '@expo/ui/swift-ui';
import {
  Animation,
  animation,
  clipped,
  frame,
  offset,
  onAppear,
  opacity,
} from '@expo/ui/swift-ui/modifiers';
import { useState, type ReactNode } from 'react';

export function StepTransition({
  animate,
  children,
}: Readonly<{ animate: boolean; children: ReactNode }>) {
  const [appeared, setAppeared] = useState(false);
  const visible = appeared || !animate;

  return (
    <VStack
      spacing={0}
      modifiers={[
        frame({ maxWidth: Infinity, maxHeight: Infinity }),
        opacity(visible ? 1 : 0.35),
        offset({ y: visible ? 0 : 12 }),
        animation(Animation.easeOut({ duration: 0.23 }), visible),
        clipped(),
        onAppear(() => setAppeared(true)),
      ]}
    >
      {children}
    </VStack>
  );
}
