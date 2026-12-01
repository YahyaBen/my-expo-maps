import { Button, Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  paddingAll,
  size,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

type CounterProps = { count: number };

function CounterWidget({ count = 0 }: CounterProps, { colorScheme }: WidgetEnvironment) {
  'widget';

  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F3F6FC' : '#131A2B';
  const buttonColors = {
    containerColor: isDark ? '#334267' : '#DCE5FA',
    contentColor: textColor,
    disabledContentColor: isDark ? '#9CA9C4' : '#506082',
  };
  return (
    <Column
      horizontalAlignment="center"
      verticalArrangement="center"
      modifiers={[
        fillMaxSize(),
        background(isDark ? '#131A2B' : '#F3F6FC'),
        cornerRadius(16),
        paddingAll(8),
      ]}
    >
      <Text color={textColor} style={{ fontSize: 34, fontWeight: 'bold' }} maxLines={1}>
        {String(count)}
      </Text>
      <Row>
        <Button
          enabled={count > 0}
          colors={buttonColors}
          modifiers={[size(44, 44)]}
          onClick={() => ({ count: Math.max(0, count - 1) })}
        >
          <Text>−</Text>
        </Button>
        <Spacer modifiers={[width(6)]} />
        <Button
          colors={buttonColors}
          modifiers={[size(44, 44)]}
          onClick={() => ({ count: count + 1 })}
        >
          <Text>+</Text>
        </Button>
      </Row>
    </Column>
  );
}

export default createWidget('WelcomeWidget', CounterWidget, { count: 0 });
