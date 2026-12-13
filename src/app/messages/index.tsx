import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, type ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ConversationSummary } from '@/api/contact';
import { DirectionView } from '@/components/ui/direction-view';
import { colors, pageGutter, spacing } from '@/design-system';
import { ConversationCard, ConversationsSkeleton } from '@/features/contact/components/conversation-parts';
import { useConversations } from '@/features/contact/use-conversations';
import { DOCS, DocumentsHeader, DocumentsMessage, PillButton, TextAction } from '@/features/documents/components/document-parts';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
const write = () => router.push('/contact');
const open = (item: ConversationSummary) => router.push({ pathname: '/messages/[id]', params: { id: item.id } });

/** "رسائلي مع دقة": the signed-in customer's conversations (GET /api/contact/messages). */
export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const list = useConversations();
  const { refresh } = list;

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  let body: ReactElement;
  if (list.status === 'loading') {
    body = (
      <View style={styles.padded}>
        <ConversationsSkeleton />
      </View>
    );
  } else if (list.status === 'error') {
    body = (
      <View style={styles.padded}>
        <DocumentsMessage icon="error" title="تعذر تحميل رسائلك" text={list.error ?? undefined} action={<TextAction label="إعادة المحاولة" onPress={() => void refresh()} />} />
      </View>
    );
  } else {
    body = (
      <FlatList
        data={list.items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ConversationCard item={item} onPress={open} />}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.xl }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => void list.loadMore()}
        ListHeaderComponent={
          list.items.length ? (
            <View style={styles.actions}>
              <PillButton label="رسالة جديدة" icon="add_circle" onPress={write} />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <DocumentsMessage
            icon="chat"
            title="لا توجد رسائل بعد"
            text="ابعت استفسارك لفريق دقة وهتلاقي الرد هنا وفي إشعاراتك."
            action={<TextAction label="تواصل معانا" onPress={write} />}
          />
        }
      />
    );
  }

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="رسائلي مع دقة" subtitle="استفساراتك وردود فريق دقة" onBack={back} />
      </View>
      {body}
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  top: { backgroundColor: colors.background, zIndex: 1 },
  padded: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md },
  list: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md, gap: spacing.sm },
  actions: { flexDirection: 'row' },
});
