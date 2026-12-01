import { Box, useMaterialColors } from '@expo/ui/jetpack-compose';
import {
  background,
  fillMaxHeight,
  height,
  matchParentSize,
  padding,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import type { TimelineRailProps } from './timeline-rail';

export function TimelineRail({
  children,
  color,
  width: railWidth,
  start,
  top,
  height: railHeight,
}: Readonly<TimelineRailProps>) {
  const { outlineVariant } = useMaterialColors();

  return (
    <Box contentAlignment="topStart">
      <Box modifiers={[matchParentSize(), padding(start, top, 0, 0)]}>
        <Box
          modifiers={[
            width(railWidth),
            railHeight === undefined ? fillMaxHeight() : height(railHeight),
            background(color ?? outlineVariant),
          ]}
        />
      </Box>
      {children}
    </Box>
  );
}
