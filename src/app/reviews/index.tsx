import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, type ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ReviewRequestSummary } from '@/api/reviews';
import { DirectionView } from '@/components/ui/direction-view';
import { colors, pageGutter, spacing } from '@/design-system';
import { DOCS, DocumentsHeader, DocumentsMessage, PillButton, TextAction } from '@/features/documents/components/document-parts';
import { RequestCard, RequestCardSkeleton, RequestsListSkeleton, StatusChips } from '@/features/reviews/components/review-parts';
import { useReviewRequests } from '@/features/reviews/use-review-requests';

/**
 * "طلبات المراجعة": the signed-in customer's review requests (GET /api/review-requests), with a
 * status filter, more pages on scroll and pull to refresh. "طلب مراجعة جديد" opens a general
 * request (entry C). Each card shows the number, service, date, status and "مطلوب إجراء منك".
 */
export default function ReviewRequestsScreen() {
  const insets = useSafeAreaInsets();
  const list = useReviewRequests();
  const { refresh } = list;

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const back = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/documents')), []);
  const create = useCallback(() => router.push('/reviews/new'), []);
  const open = useCallback((request: ReviewRequestSummary) => router.push({ pathname: '/reviews/[id]', params: { id: request.id } }), []);
  const bottomPadding = insets.bottom + spacing.xl;

  let body: ReactElement;
  if (list.status === 'idle' || list.status === 'loading') {
    body = (
      <View style={styles.padded}>
        <RequestsListSkeleton />
      </View>
    );
  } else if (list.status === 'error') {
    body = (
      <View style={styles.padded}>
        <DocumentsMessage icon="error" title="تعذر تحميل طلباتك" text={list.error ?? undefined} action={<TextAction label="إعادة المحاولة" onPress={() => void refresh()} />} />
      </View>
    );
  } else {
    const listState = list.switchingFilter ? (list.error ? 'error' : 'loading') : list.items.length === 0 ? 'empty' : 'items';
    body = (
      <FlatList
        data={listState === 'items' ? list.items : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RequestCard request={item} onPress={open} />}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={[styles.list, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (listState === 'items' && list.hasMore) void list.loadMore();
        }}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.actionsRow}>
              <PillButton label="طلب مراجعة جديد" icon="add_circle" onPress={create} />
            </View>
            <StatusChips value={list.filter} onChange={list.setFilter} />
          </View>
        }
        ListEmptyComponent={
          listState === 'loading' ? (
            <RequestsListSkeleton cards={3} withHeader={false} />
          ) : listState === 'error' ? (
            <DocumentsMessage icon="error" title="تعذر تحميل طلباتك" text={list.error ?? undefined} action={<TextAction label="إعادة المحاولة" onPress={() => void refresh()} />} />
          ) : list.filter ? (
            <DocumentsMessage icon="fact_check" title="لا توجد طلبات بهذه الحالة" text="اختر حالة أخرى لعرض طلباتك." />
          ) : (
            <DocumentsMessage
              icon="fact_check"
              title="لا توجد طلبات مراجعة بعد"
              text="أرسل مستنداتك لفريق دقة لمراجعتها مبدئياً، وتابع حالة طلبك من هنا."
              action={<TextAction label="طلب مراجعة جديد" onPress={create} />}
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
        <DocumentsHeader title="طلبات المراجعة" subtitle="تابع طلبات مراجعة مستنداتك وعروض الأسعار" onBack={back} />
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
  headerBlock: { gap: spacing.md, marginBottom: spacing.md },
  actionsRow: { flexDirection: 'row' },
  separator: { height: spacing.sm },
  more: { marginTop: spacing.sm },
});
