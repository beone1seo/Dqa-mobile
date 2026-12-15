import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, type ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ConversationSummary } from '@/api/contact';
import { useTabBarInset } from '@/components/navigation/bottom-tab-bar';
import { DirectionView } from '@/components/ui/direction-view';
import { useAuth } from '@/context/auth-context';
import { useInbox } from '@/context/inbox-context';
import { colors, pageGutter, spacing } from '@/design-system';
import { GuestSignInPrompt } from '@/features/auth/components/guest-sign-in-prompt';
import { ConversationCard, ConversationsSkeleton } from '@/features/contact/components/conversation-parts';
import { useConversations } from '@/features/contact/use-conversations';
import { DOCS, DocumentsHeader, DocumentsMessage, FilterChips, PillButton, TextAction } from '@/features/documents/components/document-parts';
import { RequestCard, RequestCardSkeleton, RequestsSkeleton } from '@/features/requests/components/request-card';
import { SectionSwitch } from '@/features/requests/components/section-switch';
import { isMyRequestsSection, openRequest, type MyRequestsSection } from '@/features/requests/navigation';
import { useMyRequests, type SubmittedRequestType } from '@/features/requests/use-my-requests';
import { OutlinePill } from '@/features/reviews/components/review-parts';
import { servicesNav } from '@/features/services/navigation';

const FILTERS: readonly { value: SubmittedRequestType | null; count: 'requests' | SubmittedRequestType; label: string }[] = [
  { value: null, count: 'requests', label: 'الكل' },
  { value: 'service', count: 'service', label: 'طلبات الخدمات' },
  { value: 'documents', count: 'documents', label: 'مراجعة المستندات' },
];

const writeMessage = () => router.push('/contact');
const openConversation = (item: ConversationSummary) => router.push({ pathname: '/messages/[id]', params: { id: item.id } });

/**
 * "طلباتي": everything the signed-in customer has with DQA, in two clearly separated sections:
 *  - "الطلبات المقدمة": service requests (questionnaires) and document reviews, with their filters;
 *  - "المحادثات والرسائل": the conversations with the team (what "رسائلي مع دقة" used to be).
 * Both are read again whenever the screen is shown and when a notification arrives (a reply or a
 * new status). ?section=messages opens the conversations (menu, profile, a conversation's back).
 */
export default function RequestsScreen() {
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const signedIn = auth.status === 'authenticated';
  const params = useLocalSearchParams<{ section?: string }>();
  // The section lives in the address (?section=), so menus, the profile and a conversation's back
  // can open either one, and a later "back" lands on the same section.
  const section: MyRequestsSection = isMyRequestsSection(params.section) ? params.section : 'requests';
  const requests = useMyRequests();
  const conversations = useConversations();
  const refreshRequests = requests.refresh;
  const refreshConversations = conversations.refresh;
  const latest = useInbox().items[0]?.id;
  const bottomPadding = useTabBarInset(spacing.lg);

  useFocusEffect(
    useCallback(() => {
      // `latest`: a new notification can mean a request changed or the team replied.
      void latest;
      if (!signedIn) return;
      void refreshRequests();
      void refreshConversations();
    }, [signedIn, refreshRequests, refreshConversations, latest]),
  );

  const choose = useCallback((next: MyRequestsSection) => router.setParams({ section: next }), []);

  let body: ReactElement;
  if (!signedIn) {
    body = (
      <View style={styles.padded}>
        <GuestSignInPrompt />
      </View>
    );
  } else {
    const switcher = (
      <SectionSwitch
        value={section}
        onChange={choose}
        items={[
          { value: 'requests', label: 'الطلبات المقدمة', icon: 'assignment', count: requests.counts?.requests },
          { value: 'messages', label: 'المحادثات والرسائل', icon: 'chat', count: requests.counts?.contact },
        ]}
      />
    );
    body = section === 'requests' ? <SubmittedRequests list={requests} header={switcher} bottomPadding={bottomPadding} /> : <Conversations list={conversations} header={switcher} bottomPadding={bottomPadding} />;
  }

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="طلباتي" subtitle="طلباتك ومحادثاتك مع فريق دقة في مكان واحد" onBack={() => router.navigate('/')} />
      </View>
      {body}
    </DirectionView>
  );
}

/** "الطلبات المقدمة": service requests and document reviews, filtered by kind. */
function SubmittedRequests({ list, header, bottomPadding }: { list: ReturnType<typeof useMyRequests>; header: ReactElement; bottomPadding: number }) {
  const { refresh } = list;
  const retry = <TextAction label="إعادة المحاولة" onPress={() => void refresh()} />;

  if (list.status !== 'ready') {
    return (
      <View style={[styles.padded, styles.headerBlock]}>
        {header}
        {list.status === 'loading' ? <RequestsSkeleton /> : <DocumentsMessage icon="error" title="تعذر تحميل طلباتك" text={list.error ?? undefined} action={retry} />}
      </View>
    );
  }

  const { counts, type } = list;
  return (
    <FlatList
      data={list.switchingType ? [] : list.items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <RequestCard item={item} onPress={openRequest} />}
      ItemSeparatorComponent={Separator}
      contentContainerStyle={[styles.list, { paddingBottom: bottomPadding }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} />}
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (!list.switchingType) void list.loadMore();
      }}
      ListHeaderComponent={
        <View style={styles.headerBlock}>
          {header}
          <View style={styles.row}>
            <PillButton label="طلب خدمة جديد" icon="add_circle" onPress={servicesNav.openAll} />
          </View>
          <View style={styles.row}>
            <OutlinePill label="طلب مراجعة مستندات" icon="fact_check" onPress={() => router.push('/reviews/new')} />
          </View>
          <FilterChips items={FILTERS.map(({ value, count, label }) => ({ value, label: counts ? `${label} (${counts[count]})` : label }))} value={type} onChange={list.setType} />
        </View>
      }
      ListEmptyComponent={
        list.error ? (
          <DocumentsMessage icon="error" title="تعذر تحميل طلباتك" text={list.error} action={retry} />
        ) : list.switchingType || list.loadingMore ? (
          <RequestsSkeleton cards={3} />
        ) : (
          <DocumentsMessage
            icon="assignment"
            title={type ? 'لا توجد طلبات من هذا النوع' : 'لا توجد طلبات بعد'}
            text="اختر الخدمة المناسبة وجاوب على أسئلتها، وهتلاقي طلبك هنا بحالته وردود فريق دقة عليه."
            action={<TextAction label="تصفح الخدمات" onPress={servicesNav.openAll} />}
          />
        )
      }
      ListFooterComponent={
        list.loadingMore && list.items.length ? (
          <View style={styles.more}>
            <RequestCardSkeleton />
          </View>
        ) : undefined
      }
    />
  );
}

/** "المحادثات والرسائل": the customer's conversations with DQA (GET /api/contact/messages). */
function Conversations({ list, header, bottomPadding }: { list: ReturnType<typeof useConversations>; header: ReactElement; bottomPadding: number }) {
  const { refresh } = list;

  if (list.status !== 'ready') {
    return (
      <View style={[styles.padded, styles.headerBlock]}>
        {header}
        {list.status === 'loading' ? (
          <ConversationsSkeleton />
        ) : (
          <DocumentsMessage icon="error" title="تعذر تحميل رسائلك" text={list.error ?? undefined} action={<TextAction label="إعادة المحاولة" onPress={() => void refresh()} />} />
        )}
      </View>
    );
  }

  return (
    <FlatList
      data={list.items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ConversationCard item={item} onPress={openConversation} />}
      ItemSeparatorComponent={Separator}
      contentContainerStyle={[styles.list, { paddingBottom: bottomPadding }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} />}
      onEndReachedThreshold={0.4}
      onEndReached={() => void list.loadMore()}
      ListHeaderComponent={
        <View style={styles.headerBlock}>
          {header}
          <View style={styles.row}>
            <PillButton label="رسالة جديدة" icon="add_circle" onPress={writeMessage} />
          </View>
        </View>
      }
      ListEmptyComponent={
        <DocumentsMessage
          icon="chat"
          title="لا توجد رسائل بعد"
          text="ابعت استفسارك لفريق دقة وهتلاقي الرد هنا وفي إشعاراتك."
          action={<TextAction label="تواصل معانا" onPress={writeMessage} />}
        />
      }
      ListFooterComponent={
        list.loadingMore ? (
          <View style={styles.more}>
            <ConversationsSkeleton />
          </View>
        ) : undefined
      }
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  top: { backgroundColor: colors.background, zIndex: 1 },
  padded: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md },
  list: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md },
  headerBlock: { gap: spacing.sm, marginBottom: spacing.md },
  row: { flexDirection: 'row' },
  separator: { height: spacing.sm },
  more: { marginTop: spacing.sm },
});
