import { Column, Row } from '@expo/ui';
import { spacing } from '@/constants/layout';
import { useThemeColors } from '@/hooks/use-theme';
import { useHostColorScheme } from '../host/universal-host';
import { nativeFillWidth } from '../native/native-fill-width';
import { Shape } from '../shape/shape';
import { UniversalTextContent as Text } from '../text/universal-text';
import { TimelineRail } from './timeline-rail';

const markerSize = 10;
const markerTop = spacing.xs;
const markerCenter = markerTop + markerSize / 2;
const railWidth = 2;

export interface TimelineItem {
  id: string;
  title: string;
  time?: string;
  description?: string;
}

export interface TimelineProps {
  /** Events in display order. Format optional time labels before passing them in. */
  items: readonly TimelineItem[];
  testID?: string;
}

/** Vertical event history inside an existing Expo UI Host. */
export function Timeline({ items, testID }: Readonly<TimelineProps>) {
  const { divider } = useThemeColors(useHostColorScheme());
  if (items.length === 0) return null;

  return (
    <Column spacing={0} modifiers={nativeFillWidth} testID={testID}>
      {items.map(({ id, title, time, description }, index) => {
        const isFirst = index === 0;
        const isLast = index === items.length - 1;
        const row = (
          <Row
            key={id}
            spacing={spacing.md}
            modifiers={nativeFillWidth}
            testID={testID ? `${testID}-${id}` : undefined}
          >
            <Column style={{ paddingTop: markerTop }}>
              <Shape width={markerSize} height={markerSize} />
            </Column>
            <Column
              spacing={spacing.xs}
              modifiers={nativeFillWidth}
              style={{ paddingBottom: isLast ? 0 : spacing.xl }}
            >
              {time ? (
                <Text variant="caption" tone="muted">
                  {time}
                </Text>
              ) : null}
              <Text variant="label">{title}</Text>
              {description ? (
                <Text variant="body" tone="muted">
                  {description}
                </Text>
              ) : null}
            </Column>
          </Row>
        );
        if (isFirst && isLast) return row;

        return (
          <TimelineRail
            key={id}
            color={divider}
            width={railWidth}
            start={(markerSize - railWidth) / 2}
            top={isFirst ? markerCenter : 0}
            height={isLast ? markerCenter : undefined}
          >
            {row}
          </TimelineRail>
        );
      })}
    </Column>
  );
}
