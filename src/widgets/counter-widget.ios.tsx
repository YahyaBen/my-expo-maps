import { Button, HStack, Text, VStack } from '@expo/ui/swift-ui';
import {
  buttonStyle,
  containerBackground,
  controlSize,
  disabled,
  font,
  foregroundStyle,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

type CounterProps = { count?: number };

function CounterWidget({ count }: CounterProps, { colorScheme }: WidgetEnvironment) {
  'widget';

  const isDark = colorScheme === 'dark';
  const value = count ?? 0;
  const buttonModifiers = [
    buttonStyle('bordered'),
    controlSize('large'),
    tint(isDark ? '#B7CAFF' : '#284EAD'),
  ];
  return (
    <VStack spacing={6} modifiers={[containerBackground(isDark ? '#131A2B' : '#F3F6FC', 'widget')]}>
      <Text
        modifiers={[
          font({ weight: 'bold', size: 34 }),
          foregroundStyle(isDark ? '#F3F6FC' : '#131A2B'),
          lineLimit(1),
          minimumScaleFactor(0.5),
          monospacedDigit(),
        ]}
      >
        {String(value)}
      </Text>
      <HStack spacing={6}>
        <Button
          label="−"
          target="decrement"
          modifiers={[...buttonModifiers, disabled(value === 0)]}
          onPress={() => ({ count: Math.max(0, value - 1) })}
        />
        <Button
          label="+"
          target="increment"
          modifiers={[...buttonModifiers, disabled(count == null)]}
          onPress={() => ({ count: value + 1 })}
        />
      </HStack>
    </VStack>
  );
}

export default createWidget('WelcomeWidget', CounterWidget);
