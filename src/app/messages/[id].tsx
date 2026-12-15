import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, type ReactNode } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DirectionView } from '@/components/ui/direction-view';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { useInbox } from '@/context/inbox-context';
import { colors, pageGutter, spacing } from '@/design-system';
import { ConversationSkeleton, ConversationThread, ReplyForm } from '@/features/contact/components/conversation-parts';
import { useConversation } from '@/features/contact/use-conversations';
import { DOCS, DocumentsHeader, DocumentsMessage, TextAction } from '@/features/documents/components/document-parts';
import { isNotificationId } from '@/features/notifications/destinations';
import { openMyMessages } from '@/features/requests/navigation';

// The conversations section of "طلباتي".
const openList = openMyMessages;
const back = () => (router.canGoBack() ? router.back() : openList());

/**
 * One conversation with DQA: the screen a reply notification opens. The backend only returns the
 * signed-in customer's own conversations.
 */
export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Another conversation opened from a notification starts clean.
  return <ConversationContent key={id} id={isNotificationId(id) ? id : ''} />;
}

function ConversationContent({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const { status, conversation, refreshing, error, refresh, replace } = useConversation(id);
  const latest = useInbox().items[0]?.id;

  useFocusEffect(
    useCallback(() => {
      // `latest`: a new notification can be a reply to this conversation.
      void latest;
      if (id) void refresh();
    }, [id, refresh, latest]),
  );

  let body: ReactNode;
  if (conversation) {
    body = (
      <>
        <ConversationThread conversation={conversation} />
        <ReplyForm id={conversation.id} onSent={replace} />
      </>
    );
  } else if (id && status === 'loading') {
    body = <ConversationSkeleton />;
  } else {
    body = (
      <DocumentsMessage
        icon="error"
        title={id ? 'تعذر تحميل المحادثة' : 'الرسالة غير موجودة'}
        text={id ? (error ?? undefined) : 'افتح الرسالة من قائمة رسائلك.'}
        action={id ? <TextAction label="إعادة المحاولة" onPress={() => void refresh()} /> : <TextAction label="محادثاتي في طلباتي" onPress={openList} />}
      />
    );
  }

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="محادثة مع دقة" subtitle="ضمن طلباتي ← المحادثات والرسائل" onBack={back} />
      </View>
      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        showsVerticalScrollIndicator={false}
        refreshControl={id ? <RefreshControl refreshing={refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} /> : undefined}>
        {body}
      </KeyboardAwareScrollView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  top: { backgroundColor: colors.background, zIndex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md, gap: spacing.sm },
});
