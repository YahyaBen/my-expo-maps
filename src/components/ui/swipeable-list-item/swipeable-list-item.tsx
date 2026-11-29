import { spacing } from '@/constants/layout';
import { useThemeColors } from '@/hooks/use-theme';
import { Row, Text } from '@expo/ui';
import { useRef, useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
  type SwipeableProps,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { UniversalHost, useHostColorScheme, useHostLayoutDirection } from '../host/universal-host';
import { nativeFillWidth } from '../native/native-fill-width';

export type SwipeableListAction = {
  id: 'archive' | 'delete';
  label: string;
  onPress: () => void;
};

export type SwipeableListItemProps = {
  title: string;
  action: SwipeableListAction;
  simultaneousWith?: SwipeableProps['simultaneousWith'];
  onOpenChange?: (close: (() => void) | null) => void;
  testID?: string;
};

/** Render in a React Native subtree under a GestureHandlerRootView. */
export function SwipeableListItem({
  title,
  action,
  simultaneousWith,
  onOpenChange,
  testID,
}: Readonly<SwipeableListItemProps>) {
  const colors = useThemeColors(useHostColorScheme());
  const rtl = useHostLayoutDirection() === 'rightToLeft';
  const swipeable = useRef<SwipeableMethods>(null);
  const [actionVisible, setActionVisible] = useState(false);
  const destructive = action.id === 'delete';

  function close() {
    swipeable.current?.close();
  }

  function runAction() {
    close();
    action.onPress();
  }

  function renderAction() {
    return (
      <UniversalHost
        inline
        matchContents={{ horizontal: true }}
        accessibilityElementsHidden={!actionVisible}
        importantForAccessibility={actionVisible ? 'auto' : 'no-hide-descendants'}
      >
        <Row
          alignment="center"
          style={{ height: '100%', backgroundColor: destructive ? colors.error : colors.secondary }}
          onPress={runAction}
          testID={testID ? `${testID}-${action.id}` : undefined}
        >
          <Text
            style={{ paddingHorizontal: spacing.lg }}
            textStyle={{ color: destructive ? colors.onError : colors.onSecondary }}
          >
            {action.label}
          </Text>
        </Row>
      </UniversalHost>
    );
  }

  return (
    <ReanimatedSwipeable
      ref={swipeable}
      testID={testID}
      simultaneousWith={simultaneousWith}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={rtl ? renderAction : undefined}
      renderRightActions={rtl ? undefined : renderAction}
      onSwipeableWillOpen={() => {
        setActionVisible(true);
        onOpenChange?.(close);
      }}
      onSwipeableWillClose={() => {
        setActionVisible(false);
        onOpenChange?.(null);
      }}
      // Swipeable positions its panels using the device direction. The reveal edge follows the Host.
      containerStyle={{
        direction: I18nManager.isRTL ? 'rtl' : 'ltr',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
      }}
      childrenContainerStyle={{ backgroundColor: colors.surface }}
    >
      <View
        style={{ minHeight: 56, justifyContent: 'center', paddingHorizontal: spacing.lg }}
        accessible
        accessibilityRole="text"
        accessibilityLabel={title}
        accessibilityActions={[{ name: action.id, label: action.label }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === action.id) runAction();
        }}
      >
        <UniversalHost>
          <Text modifiers={nativeFillWidth} textStyle={{ color: colors.text }}>
            {title}
          </Text>
        </UniversalHost>
      </View>
    </ReanimatedSwipeable>
  );
}
