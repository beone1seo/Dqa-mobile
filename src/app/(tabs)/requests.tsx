import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, type ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RequestType } from '@/api/requests';
import { useTabBarInset } from '@/components/navigation/bottom-tab-bar';
import { DirectionView } from '@/components/ui/direction-view';
import { useAuth } from '@/context/auth-context';
import { useInbox } from '@/context/inbox-context';
import { colors, pageGutter, spacing } from '@/design-system';
import { DOCS, DocumentsHeader, DocumentsMessage, FilterChips, PillButton, TextAction } from '@/features/documents/components/document-parts';
import { RequestCard, RequestCardSkeleton, RequestsSkeleton } from '@/features/requests/components/request-card';
import { openRequest } from '@/features/requests/navigation';
import { useMyRequests } from '@/features/requests/use-my-requests';
import { OutlinePill } from '@/features/reviews/components/review-parts';
import { servicesNav } from '@/features/services/navigation';

const FILTERS: readonly { value: RequestType | null; count: 'all' | RequestType; label: string }[] = [
  { value: null, count: 'all', label: 'الكل' },
  { value: 'service', count: 'service', label: 'طلبات الخدمات' },
  { value: 'documents', count: 'documents', label: 'مراجعة المستندات' },
  { value: 'contact', count: 'contact', label: 'رسائل التواصل' },
];

/**
 * "طلباتي": everything the signed-in customer sent (questionnaires, document reviews, contact
 * messages), latest activity first. It is read again whenever the screen is shown and when a
 * notification arrives (a reply or a new status).
 */
export default function RequestsScreen() {
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const signedIn = auth.status === 'authenticated';
  const list = useMyRequests();
  const { refresh } = list;
  const latest = useInbox().items[0]?.id;
  const bottomPadding = useTabBarInset(spacing.lg);

  useFocusEffect(
    useCallback(() => {
      // `latest`: a new notification can mean a request changed.
      void latest;
      if (signedIn) void refresh();
    }, [signedIn, refresh, latest]),
  );

  const retry = <TextAction label="إعادة المحاولة" onPress={() => void refresh()} />;
  let body: ReactElement;
  if (!signedIn) {
    body = (
      <View style={styles.padded}>
        <DocumentsMessage
          icon="assignment"
          title="سجّل الدخول لعرض طلباتك"
          text="تابع حالة طلباتك وردود فريق دقة ومواعيدك بعد تسجيل الدخول إلى حسابك."
          action={<TextAction label="تسجيل الدخول" onPress={() => void auth.logout()} />}
        />
      </View>
    );
  } else if (list.status === 'loading') {
    body = (
      <View style={styles.padded}>
        <RequestsSkeleton />
      </View>
    );
  } else if (list.status === 'error') {
    body = (
      <View style={styles.padded}>
        <DocumentsMessage icon="error" title="تعذر تحميل طلباتك" text={list.error ?? undefined} action={retry} />
      </View>
    );
  } else {
    const { counts, type } = list;
    body = (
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
          ) : list.switchingType ? (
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
          list.loadingMore ? (
            <View style={styles.more}>
              <RequestCardSkeleton />
            </View>
          ) : undefined
        }
      />
    );
  }

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="طلباتي" subtitle="تابع حالة طلباتك وردود فريق دقة ومواعيدك" onBack={() => router.navigate('/')} />
      </View>
      {body}
    </DirectionView>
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
