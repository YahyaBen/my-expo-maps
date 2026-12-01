import { Background, Rectangle } from '@expo/ui/swift-ui';
import { accessibilityHidden, foregroundStyle, frame, padding } from '@expo/ui/swift-ui/modifiers';
import type { TimelineRailProps } from './timeline-rail';

export function TimelineRail({
  children,
  color,
  width,
  start,
  top,
  height,
}: Readonly<TimelineRailProps>) {
  return (
    <Background alignment="topLeading">
      {children}
      <Background.Content>
        <Rectangle
          modifiers={[
            foregroundStyle(color ?? { type: 'hierarchical', style: 'quaternary' }),
            frame({ width, height }),
            padding({ leading: start, top }),
            accessibilityHidden(),
          ]}
        />
      </Background.Content>
    </Background>
  );
}
