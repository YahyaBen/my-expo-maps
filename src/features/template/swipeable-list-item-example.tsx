import { screenContentMaxWidth, spacing } from '@/constants/layout';
import { horizontalSafeAreaInset } from '@/lib/screen-insets';
import {
  Button,
  Column,
  PageFrame,
  SwipeableListItem,
  UniversalHost,
  UniversalTextContent,
} from '@components/ui';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  useNativeGesture,
} from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const sampleItems = Array.from({ length: 24 }, (_, index) => index + 1);
type OpenRow = { id: number; close: () => void };

export function SwipeableListItemExample({
  title,
  onBack,
}: Readonly<{ title: string; onBack: () => void }>) {
  return (
    <PageFrame title={title} onBack={onBack}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SwipeableListDemo />
      </GestureHandlerRootView>
    </PageFrame>
  );
}

function SwipeableListDemo() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scrollGesture = useNativeGesture({});
  const [items, setItems] = useState(sampleItems);
  const [lastAction, setLastAction] = useState<'archived' | 'deleted'>();
  const openRow = useRef<OpenRow | null>(null);

  function closeOpenRow() {
    const row = openRow.current;
    openRow.current = null;
    row?.close();
  }

  function trackOpenRow(id: number, close: (() => void) | null) {
    if (close) {
      if (openRow.current?.id !== id) closeOpenRow();
      openRow.current = { id, close };
    } else if (openRow.current?.id === id) {
      openRow.current = null;
    }
  }

  function removeItem(id: number, action: 'archived' | 'deleted') {
    setItems((current) => current.filter((item) => item !== id));
    setLastAction(action);
  }

  return (
    <GestureDetector gesture={scrollGesture}>
      <FlatList
        data={items}
        keyExtractor={String}
        onScrollBeginDrag={closeOpenRow}
        style={{ flex: 1, alignSelf: 'center', width: '100%', maxWidth: screenContentMaxWidth }}
        contentContainerStyle={{
          paddingHorizontal: horizontalSafeAreaInset(insets) + spacing.lg,
          paddingTop: spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
        }}
        testID="component-page-swipeable-list-item"
        ListHeaderComponent={
          <UniversalHost>
            <Column spacing={spacing.sm} style={{ paddingBottom: spacing.sm }}>
              <UniversalTextContent>
                {t('componentCatalog.descriptions.swipeable-list-item')}
              </UniversalTextContent>
              {lastAction && (
                <UniversalTextContent testID="swipeable-list-result">
                  {t(`componentCatalog.swipeableList.${lastAction}`)}
                </UniversalTextContent>
              )}
            </Column>
          </UniversalHost>
        }
        ListFooterComponent={
          lastAction ? (
            <Button
              variant="secondary"
              label={t('componentCatalog.swipeableList.reset')}
              onPress={() => {
                closeOpenRow();
                setItems(sampleItems);
                setLastAction(undefined);
              }}
              testID="swipeable-list-reset"
            />
          ) : undefined
        }
        renderItem={({ item: id }) => {
          const actionId = id % 2 === 1 ? 'archive' : 'delete';
          return (
            <SwipeableListItem
              title={t('componentCatalog.swipeableList.item', { number: id })}
              testID={`swipeable-list-row-${id}`}
              simultaneousWith={scrollGesture}
              onOpenChange={(close) => trackOpenRow(id, close)}
              action={{
                id: actionId,
                label: t(`componentCatalog.swipeableList.${actionId}`),
                onPress: () => removeItem(id, actionId === 'archive' ? 'archived' : 'deleted'),
              }}
            />
          );
        }}
      />
    </GestureDetector>
  );
}
